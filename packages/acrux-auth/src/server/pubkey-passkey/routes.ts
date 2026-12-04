import { Hono, type Context } from "hono";
import { z } from "zod";
import { passkeyRegistrationMetadataSchema, type PasskeyRegistrationMetadata } from "../../passkey-metadata";
import {
  parsePubKeyCredentialProofMessage,
  parsePubKeyProofMessage,
  PUBKEY_PROOF_CREDENTIAL_ID_MAX_LENGTH,
  PUBKEY_PROOF_CREDENTIAL_PUBLIC_KEY_MAX_LENGTH,
  PUBKEY_PROOF_MESSAGE_MAX_LENGTH,
  PubKeyProofError,
  type ParsedPubKeyCredentialProofMessage,
  type ParsedPubKeyProofMessage,
  type PubKeyProofMode,
} from "../../pubkey-proof";
import type {
  PubKeyPasskeyCredential,
  PubKeyPasskeyKeysResponse,
  PubKeyPasskeyRegisterRequest,
  PubKeyPasskeyRegisterResponse,
} from "../../pubkey-types";
import { hasJsonContentType, hasSameOrigin, parsePublicOrigin } from "../http";
import { parsePasskeyCredential, type PasskeyCredentialConfig } from "../passkey/config";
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

export type PubKeyPasskeyCompletionResult = "registered" | "conflict" | "forbidden";

export interface PubKeyPasskeyCompletionInput {
  /** 已从请求的 public_key 转换一次的宿主凭据格式。 */
  credential: PasskeyCredentialConfig;
  /** 通过严格边界校验的可选登记元数据；未提供时保持缺省。 */
  metadata?: PasskeyRegistrationMetadata;
  /** 与当前 proofMode 对应、已完成 credential 绑定与时间窗校验的 proof。 */
  proof: ParsedPubKeyProofMessage | ParsedPubKeyCredentialProofMessage;
}

export type PubKeyPasskeyCompleteRegistration = (
  input: PubKeyPasskeyCompletionInput,
) => Promise<PubKeyPasskeyCompletionResult>;

export type PubKeyPasskeyRoutesOptions = {
  /** per-isolate 公钥解析与缓存控制器。 */
  resolver: PubKeyResolver;
  /** 反向代理后的公开 origin；未配置时使用请求 origin。 */
  publicOrigin?: string;
  /**
   * proof message 模式；默认 `username` legacy 格式。
   * 显式配置 `credential-only` 后只接受 `${uuidv7}:${id}:${public_key}`。
   */
  proofMode?: PubKeyProofMode;
} & (
  | {
      /** 注册成功后的内存 Passkey 凭据集合。 */
      store: PasskeyCredentialStore;
      completeRegistration?: never;
    }
  | {
      store?: never;
      /** 验签与凭据校验通过后，由宿主完成持久化或登记门禁。 */
      completeRegistration: PubKeyPasskeyCompleteRegistration;
    }
);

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
 *   不保存 username。成功后加入内存 store，或等待宿主的 completeRegistration。
 */
export const createPubKeyPasskeyRoutes = (options: PubKeyPasskeyRoutesOptions) => {
  const { resolver, store, completeRegistration } = options;
  if (Boolean(store) === Boolean(completeRegistration)) {
    throw new Error("createPubKeyPasskeyRoutes: provide exactly one of store or completeRegistration");
  }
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

      let proof: PubKeyPasskeyCompletionInput["proof"];
      try {
        proof = parseProof(body.message, body.credential);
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

      const credential = {
        id: body.credential.id,
        publicKey: body.credential.public_key,
      };

      if (completeRegistration) {
        try {
          // completion 分支没有 store.add 代为校验，成功前必须完成相同边界检查。
          parsePasskeyCredential(credential);
        } catch {
          return errorResponse(c, 400, "Bad Request");
        }

        let result: PubKeyPasskeyCompletionResult;
        try {
          result = await completeRegistration({
            credential,
            proof,
            ...(body.metadata === undefined ? {} : { metadata: body.metadata }),
          });
        } catch {
          return errorResponse(c, 500, "Internal Server Error");
        }

        if (result === "registered") {
          return c.json({ registered: true, id: credential.id } satisfies PubKeyPasskeyRegisterResponse);
        }
        if (result === "conflict") return errorResponse(c, 409, "Conflict");
        if (result === "forbidden") return errorResponse(c, 403, "Forbidden");
        return errorResponse(c, 500, "Internal Server Error");
      }

      if (store) {
        try {
          const registered = store.add(credential);
          return c.json({ registered: true, id: registered.id } satisfies PubKeyPasskeyRegisterResponse);
        } catch (cause) {
          if (cause instanceof PasskeyCredentialConflictError) return errorResponse(c, 409, "Conflict");
          // 默认 store 的非冲突异常继续保持原有 400 语义。
          return errorResponse(c, 400, "Bad Request");
        }
      }

      // 启动时的互斥检查保证不会到达这里。
      return errorResponse(c, 500, "Internal Server Error");
    });
};

export type PubKeyPasskeyRoutes = ReturnType<typeof createPubKeyPasskeyRoutes>;
