import { Hono, type Context } from "hono";
import { z } from "zod";
import { passkeyRegistrationMetadataSchema } from "../../passkey-metadata";
import {
  parsePubKeyCredentialProofMessage,
  parsePubKeyProofMessage,
  PUBKEY_PROOF_CREDENTIAL_ID_MAX_LENGTH,
  PUBKEY_PROOF_CREDENTIAL_PUBLIC_KEY_MAX_LENGTH,
  PUBKEY_PROOF_MESSAGE_MAX_LENGTH,
  PubKeyProofError,
  type PubKeyProofMode,
} from "../../pubkey-proof";
import type {
  PubKeyPasskeyCredential,
  PubKeyPasskeyKeysResponse,
  PubKeyPasskeyRegisterRequest,
  PubKeyPasskeyRegisterResponse,
} from "../../pubkey-types";
import { hasJsonContentType, hasSameOrigin, parsePublicOrigin } from "../http";
import { PasskeyCredentialConflictError, type PasskeyCredentialStore } from "../passkey/store";
import { PubKeyError } from "../pubkey/errors";
import type { PubKeyResolver } from "../pubkey/resolver";
import { verifyDetachedSignature } from "../pubkey/verify";

const MAX_BODY_BYTES = 64 * 1024;
const MAX_FINGERPRINT_LENGTH = 128;
const MAX_SIGNATURE_LENGTH = 16_384;

const credentialSchema = z.strictObject({
  id: z.string().min(1).max(PUBKEY_PROOF_CREDENTIAL_ID_MAX_LENGTH),
  public_key: z.string().min(1).max(PUBKEY_PROOF_CREDENTIAL_PUBLIC_KEY_MAX_LENGTH),
}) satisfies z.ZodType<PubKeyPasskeyCredential>;

const registerSchema = z.strictObject({
  fingerprint: z.string().min(1).max(MAX_FINGERPRINT_LENGTH),
  message: z.string().min(1).max(PUBKEY_PROOF_MESSAGE_MAX_LENGTH),
  signature: z.string().min(1).max(MAX_SIGNATURE_LENGTH),
  credential: credentialSchema,
  metadata: passkeyRegistrationMetadataSchema.optional(),
}) satisfies z.ZodType<PubKeyPasskeyRegisterRequest>;

export type {
  PubKeyPasskeyCredential,
  PubKeyPasskeyKeysResponse,
  PubKeyPasskeyRefreshResponse,
  PubKeyPasskeyRegisterRequest,
  PubKeyPasskeyRegisterResponse,
} from "../../pubkey-types";

export interface PubKeyPasskeyErrorResponse {
  error: string;
}

export interface PubKeyPasskeyRoutesOptions {
  /** per-isolate 公钥解析与缓存控制器。 */
  resolver: PubKeyResolver;
  /** 注册成功后的内存 Passkey 凭据集合。 */
  store: PasskeyCredentialStore;
  /** 反向代理后的公开 origin；未配置时使用请求 origin。 */
  publicOrigin?: string;
  /**
   * proof message 模式；默认 `username` legacy 格式。
   * 显式配置 `credential-only` 后只接受 `${uuidv7}:${id}:${public_key}`。
   */
  proofMode?: PubKeyProofMode;
}

type ErrorStatus = 400 | 401 | 403 | 409 | 410 | 413 | 415 | 500 | 502 | 503;

const errorResponse = (c: Context, status: ErrorStatus, error: string) =>
  c.json({ error } satisfies PubKeyPasskeyErrorResponse, status);

type ParsedRegisterBody = { ok: true; value: PubKeyPasskeyRegisterRequest } | { ok: false; status: 400 | 413 };

const parseRegisterBody = async (c: Context): Promise<ParsedRegisterBody> => {
  const contentLength = c.req.header("content-length");
  if (contentLength) {
    const length = Number(contentLength);
    if (Number.isFinite(length) && length > MAX_BODY_BYTES) return { ok: false, status: 413 };
  }

  let raw: string;
  try {
    raw = await c.req.text();
  } catch {
    return { ok: false, status: 400 };
  }
  if (raw.length > MAX_BODY_BYTES) return { ok: false, status: 413 };

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, status: 400 };
  }

  const parsed = registerSchema.safeParse(json);
  return parsed.success ? { ok: true, value: parsed.data } : { ok: false, status: 400 };
};

/**
 * OpenPGP 授权 Passkey 注册路由：`GET /keys`、`POST /refresh`、`POST /register`。
 *
 * - `GET /keys` 与 `POST /refresh` 公开；refresh 只要求同源，匿名调用是有意接受的风险。
 * - `POST /register` 只做 detached signature 验签，不保存 pending、不写 session、
 *   不保存 username。成功后把 credential 加入内存 store：同 id 同 key 幂等，
 *   同 id 不同 key 返回 409。
 */
export const createPubKeyPasskeyRoutes = (options: PubKeyPasskeyRoutesOptions) => {
  const { resolver, store } = options;
  const publicOrigin = parsePublicOrigin(options.publicOrigin);
  const proofMode = options.proofMode ?? "username";
  if (proofMode !== "username" && proofMode !== "credential-only") {
    throw new Error("createPubKeyPasskeyRoutes: proofMode must be 'username' or 'credential-only'");
  }
  const parseProof = proofMode === "credential-only" ? parsePubKeyCredentialProofMessage : parsePubKeyProofMessage;

  return new Hono()
    .get("/keys", (c) =>
      c.json({
        status: resolver.status,
        keys: resolver.list(),
      } satisfies PubKeyPasskeyKeysResponse),
    )
    .post("/refresh", async (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return errorResponse(c, 403, "Forbidden");

      try {
        await resolver.refresh();
      } catch {
        // 失败时 resolver 保留旧缓存；这里只回通用错误，不暴露内部异常。
        return errorResponse(c, 502, "Key refresh failed");
      }

      return c.json({
        status: resolver.status,
        keys: resolver.list(),
      } satisfies PubKeyPasskeyKeysResponse);
    })
    .post("/register", async (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return errorResponse(c, 403, "Forbidden");
      if (!hasJsonContentType(c)) return errorResponse(c, 415, "Unsupported Media Type");

      const parsed = await parseRegisterBody(c);
      if (!parsed.ok) {
        return parsed.status === 413
          ? errorResponse(c, 413, "Payload Too Large")
          : errorResponse(c, 400, "Bad Request");
      }
      const body = parsed.value;

      const keys = resolver.list();
      // refresh 期间 status 为 loading、失败后为 error，但只要还有旧缓存就继续服务。
      if (keys.length === 0) return errorResponse(c, 503, "Service Unavailable");

      try {
        parseProof(body.message, body.credential);
      } catch (cause) {
        if (cause instanceof PubKeyProofError) {
          if (cause.code === "outside-time-window") return errorResponse(c, 410, "Gone");
          if (cause.code === "credential-mismatch") return errorResponse(c, 401, "Unauthorized");
          return errorResponse(c, 400, "Bad Request");
        }
        return errorResponse(c, 500, "Internal Server Error");
      }

      let verified: boolean;
      try {
        verified = await verifyDetachedSignature({
          keys,
          fingerprint: body.fingerprint,
          message: body.message,
          signature: body.signature,
        });
      } catch (cause) {
        // fingerprint / signature 的 OpenPGP 解析失败属于客户端输入错误，不能变成 500。
        if (cause instanceof PubKeyError) return errorResponse(c, 400, "Bad Request");
        return errorResponse(c, 500, "Internal Server Error");
      }
      if (!verified) return errorResponse(c, 401, "Unauthorized");

      try {
        const credential = store.add({
          id: body.credential.id,
          publicKey: body.credential.public_key,
        });
        return c.json({ registered: true, id: credential.id } satisfies PubKeyPasskeyRegisterResponse);
      } catch (cause) {
        if (cause instanceof PasskeyCredentialConflictError) return errorResponse(c, 409, "Conflict");
        // store 还会校验 canonical base64url 与 COSE public key。
        return errorResponse(c, 400, "Bad Request");
      }
    });
};

export type PubKeyPasskeyRoutes = ReturnType<typeof createPubKeyPasskeyRoutes>;
