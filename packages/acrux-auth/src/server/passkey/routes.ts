import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { Hono, type Context } from "hono";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";
import { z } from "zod";
import type { PasskeyRegistrationMetadata } from "../../passkey-metadata";
import { hasJsonContentType, hasSameOrigin, parsePublicOrigin } from "../http";
import type { AuthSession } from "../session";
import {
  PASSKEY_ANONYMOUS_REGISTRATION_IDENTITY,
  PASSKEY_CHALLENGE_COOKIE,
  PASSKEY_CHALLENGE_MAX_AGE_SECONDS,
  parsePasskeyChallenge,
  serializePasskeyChallenge,
  type PasskeyChallengeMode,
} from "./challenge";
import {
  encodeCredentialPublicKey,
  resolvePasskeyRelyingParty,
  type PasskeyCredentialConfig,
  type PasskeyRelyingParty,
} from "./config";
import { createPasskeyCredentialStore, type PasskeyCredentialStore } from "./store";

/** 生产默认直接使用 SimpleWebAuthn；仅测试可以注入替身验证实现。 */
export interface PasskeyVerifier {
  verifyRegistration: typeof verifyRegistrationResponse;
  verifyAuthentication: typeof verifyAuthenticationResponse;
}

const defaultVerifier: PasskeyVerifier = {
  verifyRegistration: verifyRegistrationResponse,
  verifyAuthentication: verifyAuthenticationResponse,
};

export interface PasskeyRoutesOptions {
  /** 用户可见的 RP 名称，例如站点名。 */
  rpName: string;
  /** WebAuthn user.name；与 userDisplayName 都必须非空。 */
  username: string;
  userDisplayName?: string;
  /** 登录成功写入的 opaque session identity；默认 `passkey:${username}`。 */
  sessionIdentity?: string;
  session: AuthSession;
  /** 挑战 cookie 的 HMAC 密钥；与 session / OIDC 共用 secret 时靠 `pk1.` 前缀隔离。 */
  secret: string;
  /** 反向代理后的公开 origin；未配置时使用请求 origin。 */
  publicOrigin?: string;
  /** 静态凭据；与 `store` 同时使用时作为 seed 加入 store。store 为空且未提供时登录不可用，注册仍可用。 */
  credential?: PasskeyCredentialConfig;
  /**
   * per-isolate 内存凭据集合。应用可传入以 env 静态凭据为 seed 的 store，
   * 之后运行时 `add` 的凭据对所有 options / verify 立即生效。
   */
  store?: PasskeyCredentialStore;
  /**
   * 显式允许无 session 的匿名 attestation 注册；默认 false。
   *
   * 开启后 `register/options` 与 `register/verify` 可匿名运行，但匿名 verify
   * 只返回 `{ id, public_key, metadata }`，不写 session、不自动加入 store。
   */
  allowAnonymousRegistration?: boolean;
  /** 覆盖挑战 cookie 名，主要用于测试。 */
  challengeCookieName?: string;
  /** 仅供测试注入；生产不要传。 */
  verifier?: PasskeyVerifier;
}

const challengeCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "Lax",
  path: "/",
} as const;

const credentialResponseSchema = z.looseObject({
  id: z.string().min(1),
  rawId: z.string().min(1),
  type: z.string().min(1),
  response: z.looseObject({}),
  clientExtensionResults: z.record(z.string(), z.unknown()).optional(),
});

const nonEmpty = (value: string, field: string): string => {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`createPasskeyRoutes: ${field} must not be empty`);
  return trimmed;
};

const unauthorized = (c: Context) => c.json({ error: "Unauthorized" }, 401);
const forbidden = (c: Context) => c.json({ error: "Forbidden" }, 403);
const notFound = (c: Context) => c.json({ error: "Not Found" }, 404);
const unsupportedMediaType = (c: Context) => c.json({ error: "Unsupported Media Type" }, 415);
const unavailable = (c: Context) => c.json({ error: "Service Unavailable" }, 503);

const parseResponseBody = async (c: Context): Promise<z.infer<typeof credentialResponseSchema> | undefined> => {
  const parsed = credentialResponseSchema.safeParse(await c.req.json().catch(() => undefined));
  return parsed.success ? parsed.data : undefined;
};

interface ChallengeContext {
  mode: PasskeyChallengeMode;
  challenge: string;
  relyingParty: PasskeyRelyingParty;
  identity?: string;
  anonymous?: boolean;
}

/**
 * Passkey 路由：`GET /status`、`POST /register/options|verify`、`POST /login/options|verify`。
 *
 * 凭据来自 per-isolate 内存 store：启动静态 seed + 运行时 add。登录每次读取当前列表，
 * 成功后写入配置的 sessionIdentity（默认 `passkey:<username>`）。counter 固定 0，本流程不提供克隆检测。
 *
 * 注册默认要求已登录；显式 `allowAnonymousRegistration` 后，无 session 的匿名
 * attestation 也能拿到 `{ id, public_key, metadata }`，用于后续外部授权（如 PGP proof）决定是否注册。
 */
export const createPasskeyRoutes = (options: PasskeyRoutesOptions) => {
  if (!options.secret) throw new Error("createPasskeyRoutes: secret is required");

  const publicOrigin = parsePublicOrigin(options.publicOrigin);
  const credentialStore = options.store ?? createPasskeyCredentialStore();
  if (options.credential) credentialStore.add(options.credential);
  const allowAnonymousRegistration = options.allowAnonymousRegistration === true;
  const challengeCookieName = options.challengeCookieName ?? PASSKEY_CHALLENGE_COOKIE;
  const verifier = options.verifier ?? defaultVerifier;
  const rpName = nonEmpty(options.rpName, "rpName");
  const username = nonEmpty(options.username, "username");
  const userDisplayName = nonEmpty(options.userDisplayName ?? username, "userDisplayName");
  const sessionIdentity = nonEmpty(options.sessionIdentity ?? `passkey:${username}`, "sessionIdentity");

  const writeChallenge = async (c: Context, context: ChallengeContext): Promise<void> => {
    await setSignedCookie(
      c,
      challengeCookieName,
      serializePasskeyChallenge({
        mode: context.mode,
        challenge: context.challenge,
        iat: Date.now(),
        rpID: context.relyingParty.rpID,
        origin: context.relyingParty.origin,
        identity: context.identity,
        ...(context.anonymous ? { anonymous: true as const } : {}),
      }),
      options.secret,
      { ...challengeCookieOptions, maxAge: PASSKEY_CHALLENGE_MAX_AGE_SECONDS },
    );
  };

  /** 单次使用：读取后立即删除，无论后续校验是否通过。 */
  const consumeChallenge = async (
    c: Context,
    mode: PasskeyChallengeMode,
  ): Promise<ReturnType<typeof parsePasskeyChallenge>> => {
    let raw: string | false | undefined;
    try {
      raw = await getSignedCookie(c, options.secret, challengeCookieName);
    } catch {
      raw = undefined;
    }
    deleteCookie(c, challengeCookieName, challengeCookieOptions);
    return parsePasskeyChallenge(raw, mode);
  };

  return new Hono()
    .get("/status", (c) => c.json({ enabled: credentialStore.list().length > 0 }))
    .post("/register/options", async (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return forbidden(c);

      const identity = await options.session.get(c);
      if (!identity && !allowAnonymousRegistration) return unauthorized(c);

      const credentials = credentialStore.list();
      const relyingParty = resolvePasskeyRelyingParty(publicOrigin, c.req.url);
      const registrationOptions = await generateRegistrationOptions({
        rpName,
        rpID: relyingParty.rpID,
        userName: username,
        userDisplayName,
        attestationType: "none",
        excludeCredentials: credentials.length ? credentials.map((credential) => ({ id: credential.id })) : undefined,
        authenticatorSelection: { residentKey: "discouraged", userVerification: "required" },
      });

      await writeChallenge(c, {
        mode: "registration",
        challenge: registrationOptions.challenge,
        relyingParty,
        identity: identity ?? PASSKEY_ANONYMOUS_REGISTRATION_IDENTITY,
        anonymous: !identity,
      });
      return c.json(registrationOptions);
    })
    .post("/register/verify", async (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return forbidden(c);
      if (!hasJsonContentType(c)) return unsupportedMediaType(c);

      const identity = await options.session.get(c);
      // 未开启匿名且无 session 时保持旧行为：直接 401，不消费挑战。
      if (!identity && !allowAnonymousRegistration) return unauthorized(c);

      const challenge = await consumeChallenge(c, "registration");
      if (!challenge) return unauthorized(c);

      if (challenge.anonymous) {
        // 匿名挑战只能在无 session 时使用，防止把已有登录身份借给匿名流程。
        if (identity) return unauthorized(c);
        if (challenge.identity !== PASSKEY_ANONYMOUS_REGISTRATION_IDENTITY) return unauthorized(c);
      } else if (!identity || !challenge.identity || challenge.identity !== identity) {
        return unauthorized(c);
      }

      const body = await parseResponseBody(c);
      if (!body) return unauthorized(c);

      try {
        const result = await verifier.verifyRegistration({
          response: body as unknown as RegistrationResponseJSON,
          expectedChallenge: challenge.challenge,
          expectedOrigin: challenge.origin,
          expectedRPID: challenge.rpID,
          requireUserPresence: true,
          requireUserVerification: true,
        });
        if (!result.verified) return unauthorized(c);

        // 匿名路径只回传 attestation 结果，不写 session、不加入 store；是否注册由应用决定。
        const registrationInfo = result.registrationInfo;
        const registered = registrationInfo.credential;
        const metadata: PasskeyRegistrationMetadata = {
          aaguid: registrationInfo.aaguid,
          fmt: registrationInfo.fmt,
          counter: registered.counter,
          ...(registered.transports === undefined ? {} : { transports: registered.transports }),
          backup_eligible: registrationInfo.credentialDeviceType === "multiDevice",
          backed_up: registrationInfo.credentialBackedUp,
          device_type: registrationInfo.credentialDeviceType,
        };
        return c.json({
          id: registered.id,
          public_key: encodeCredentialPublicKey(registered.publicKey),
          metadata,
        });
      } catch {
        return unauthorized(c);
      }
    })
    .post("/login/options", async (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return forbidden(c);

      const credentials = credentialStore.list();
      if (credentials.length === 0) return unavailable(c);

      const relyingParty = resolvePasskeyRelyingParty(publicOrigin, c.req.url);
      const authenticationOptions = await generateAuthenticationOptions({
        rpID: relyingParty.rpID,
        allowCredentials: credentials.map((credential) => ({ id: credential.id })),
        userVerification: "required",
      });

      await writeChallenge(c, {
        mode: "authentication",
        challenge: authenticationOptions.challenge,
        relyingParty,
      });
      return c.json(authenticationOptions);
    })
    .post("/login/verify", async (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return forbidden(c);

      const credentials = credentialStore.list();
      if (credentials.length === 0) return unavailable(c);
      if (!hasJsonContentType(c)) return unsupportedMediaType(c);

      const challenge = await consumeChallenge(c, "authentication");
      if (!challenge) return unauthorized(c);

      const body = await parseResponseBody(c);
      if (!body) return unauthorized(c);

      const credential = credentials.find((candidate) => candidate.id === body.id);
      // 未知凭据明确 404，客户端可据此调用 Signal API。
      if (!credential) return notFound(c);

      try {
        const result = await verifier.verifyAuthentication({
          response: body as unknown as AuthenticationResponseJSON,
          expectedChallenge: challenge.challenge,
          expectedOrigin: challenge.origin,
          expectedRPID: challenge.rpID,
          credential: { id: credential.id, publicKey: credential.publicKey, counter: credential.counter },
          requireUserVerification: true,
        });
        if (!result.verified) return unauthorized(c);
      } catch {
        return unauthorized(c);
      }

      await options.session.set(c, sessionIdentity);
      return c.json({ authenticated: true });
    });
};

export type PasskeyRoutes = ReturnType<typeof createPasskeyRoutes>;
