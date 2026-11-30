import { Hono, type Context } from "hono";
import { z } from "zod";
import type { ResolvedPubKey } from "../../pubkey-types";
import { hasJsonContentType, hasSameOrigin, parsePublicOrigin } from "../http";
import { PasskeyCredentialConflictError, type PasskeyCredentialStore } from "../passkey/store";
import { PubKeyError } from "../pubkey/errors";
import type { PubKeyResolver, PubKeyResolverStatus } from "../pubkey/resolver";
import { verifyDetachedSignature } from "../pubkey/verify";

/** 消息时间戳允许的最大回溯窗口。 */
const MAX_AGE_MS = 5 * 60_000;
/** 消息时间戳允许的最大未来偏移。 */
const MAX_FUTURE_MS = 60_000;

const MAX_BODY_BYTES = 64 * 1024;
const MAX_FINGERPRINT_LENGTH = 128;
const MAX_MESSAGE_LENGTH = 8192;
const MAX_SIGNATURE_LENGTH = 16_384;
/** WebAuthn 允许 credential id 最多 1023 字节，base64url 后约 1364 字符。 */
const MAX_CREDENTIAL_ID_LENGTH = 2048;
const MAX_CREDENTIAL_PUBLIC_KEY_LENGTH = 4096;
const MAX_USERNAME_LENGTH = 256;

/**
 * canonical UUIDv7：固定连字符位置、version 7、RFC 4122 variant。
 * 大小写不敏感，但要求完整的 8-4-4-4-12 形式。
 */
const UUID_V7_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const credentialSchema = z.strictObject({
  id: z.string().min(1).max(MAX_CREDENTIAL_ID_LENGTH),
  public_key: z.string().min(1).max(MAX_CREDENTIAL_PUBLIC_KEY_LENGTH),
});

const registerSchema = z.strictObject({
  fingerprint: z.string().min(1).max(MAX_FINGERPRINT_LENGTH),
  message: z.string().min(1).max(MAX_MESSAGE_LENGTH),
  signature: z.string().min(1).max(MAX_SIGNATURE_LENGTH),
  credential: credentialSchema,
});

export type PubKeyPasskeyCredential = z.infer<typeof credentialSchema>;

/** `POST /register` 请求体；字段名与浏览器端 PGP proof 一致。 */
export type PubKeyPasskeyRegisterRequest = z.infer<typeof registerSchema>;

export interface PubKeyPasskeyKeysResponse {
  status: PubKeyResolverStatus;
  keys: ResolvedPubKey[];
}

export type PubKeyPasskeyRefreshResponse = PubKeyPasskeyKeysResponse;

export interface PubKeyPasskeyRegisterResponse {
  registered: true;
  id: string;
}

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
}

type ErrorStatus = 400 | 401 | 403 | 409 | 410 | 413 | 415 | 500 | 502 | 503;

const errorResponse = (c: Context, status: ErrorStatus, error: string) =>
  c.json({ error } satisfies PubKeyPasskeyErrorResponse, status);

/** 消息自身的格式/时效问题；status 决定映射到 400、401 或 410。 */
class ProofError extends Error {
  readonly status: 400 | 401 | 410;

  constructor(status: 400 | 401 | 410) {
    super("Invalid proof");
    this.name = "ProofError";
    this.status = status;
  }
}

/**
 * 解析 `${uuidv7}:${username}:${credential.id}:${credential.public_key}`。
 *
 * username 可能含冒号，因此先用第一个冒号切出 UUID，再用固定 credential 后缀
 * 反推 username。只接受 canonical UUIDv7，并以其中 48 bit 毫秒时间戳判断窗口。
 */
const parseMessageTimestamp = (message: string, credential: PubKeyPasskeyCredential): void => {
  if (message.includes("\n") || message.includes("\r")) throw new ProofError(400);

  const separator = message.indexOf(":");
  if (separator <= 0) throw new ProofError(400);

  const uuid = message.slice(0, separator);
  if (!UUID_V7_PATTERN.test(uuid)) throw new ProofError(400);

  const timestamp = Number.parseInt(uuid.slice(0, 8) + uuid.slice(9, 13), 16);
  const now = Date.now();
  if (timestamp < now - MAX_AGE_MS || timestamp > now + MAX_FUTURE_MS) throw new ProofError(410);

  const remainder = message.slice(separator + 1);
  // 结构上至少要能容纳 username、credential id 与 public key 两处分隔。
  if (remainder.split(":").length < 3) throw new ProofError(400);

  const suffix = `:${credential.id}:${credential.public_key}`;
  if (!remainder.endsWith(suffix)) throw new ProofError(401);

  const username = remainder.slice(0, remainder.length - suffix.length);
  if (username.trim() === "" || username.length > MAX_USERNAME_LENGTH) throw new ProofError(400);
};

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
        parseMessageTimestamp(body.message, body.credential);
      } catch (cause) {
        if (cause instanceof ProofError) {
          if (cause.status === 410) return errorResponse(c, 410, "Gone");
          if (cause.status === 401) return errorResponse(c, 401, "Unauthorized");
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
