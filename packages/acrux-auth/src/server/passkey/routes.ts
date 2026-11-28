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
import { hasJsonContentType, hasSameOrigin, parsePublicOrigin } from "../http";
import type { AuthSession } from "../session";
import {
  PASSKEY_CHALLENGE_COOKIE,
  PASSKEY_CHALLENGE_MAX_AGE_SECONDS,
  parsePasskeyChallenge,
  serializePasskeyChallenge,
  type PasskeyChallengeMode,
} from "./challenge";
import {
  encodeCredentialPublicKey,
  parsePasskeyCredential,
  resolvePasskeyRelyingParty,
  type PasskeyCredentialConfig,
} from "./config";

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
  session: AuthSession;
  /** 挑战 cookie 的 HMAC 密钥；与 session / OIDC 共用 secret 时靠 `pk1.` 前缀隔离。 */
  secret: string;
  /** 反向代理后的公开 origin；未配置时使用请求 origin。 */
  publicOrigin?: string;
  /** 唯一凭据；缺省时注册仍可用，登录明确不可用。 */
  credential?: PasskeyCredentialConfig;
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

/**
 * Passkey 路由：`GET /status`、`POST /register/options|verify`、`POST /login/options|verify`。
 *
 * 单凭据流程，不做用户/凭据管理。注册要求已登录；登录成功后写入
 * `passkey:<username>` session。counter 固定 0，本流程不提供克隆检测。
 */
export const createPasskeyRoutes = (options: PasskeyRoutesOptions) => {
  if (!options.secret) throw new Error("createPasskeyRoutes: secret is required");

  const publicOrigin = parsePublicOrigin(options.publicOrigin);
  const credential = parsePasskeyCredential(options.credential);
  const challengeCookieName = options.challengeCookieName ?? PASSKEY_CHALLENGE_COOKIE;
  const verifier = options.verifier ?? defaultVerifier;
  const rpName = nonEmpty(options.rpName, "rpName");
  const username = nonEmpty(options.username, "username");
  const userDisplayName = nonEmpty(options.userDisplayName ?? username, "userDisplayName");

  const writeChallenge = async (
    c: Context,
    mode: PasskeyChallengeMode,
    challenge: string,
    relyingParty: { origin: string; rpID: string },
    identity?: string,
  ): Promise<void> => {
    await setSignedCookie(
      c,
      challengeCookieName,
      serializePasskeyChallenge({
        mode,
        challenge,
        iat: Date.now(),
        rpID: relyingParty.rpID,
        origin: relyingParty.origin,
        identity,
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
    .get("/status", (c) => c.json({ enabled: credential !== undefined }))
    .post("/register/options", async (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return forbidden(c);

      const identity = await options.session.get(c);
      if (!identity) return unauthorized(c);

      const relyingParty = resolvePasskeyRelyingParty(publicOrigin, c.req.url);
      const registrationOptions = await generateRegistrationOptions({
        rpName,
        rpID: relyingParty.rpID,
        userName: username,
        userDisplayName,
        attestationType: "none",
        excludeCredentials: credential ? [{ id: credential.id }] : undefined,
        authenticatorSelection: { residentKey: "discouraged", userVerification: "required" },
      });

      await writeChallenge(c, "registration", registrationOptions.challenge, relyingParty, identity);
      return c.json(registrationOptions);
    })
    .post("/register/verify", async (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return forbidden(c);
      if (!hasJsonContentType(c)) return unsupportedMediaType(c);

      const identity = await options.session.get(c);
      if (!identity) return unauthorized(c);

      const challenge = await consumeChallenge(c, "registration");
      if (!challenge?.identity || challenge.identity !== identity) return unauthorized(c);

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

        const registered = result.registrationInfo.credential;
        return c.json({
          id: registered.id,
          public_key: encodeCredentialPublicKey(registered.publicKey),
        });
      } catch {
        return unauthorized(c);
      }
    })
    .post("/login/options", async (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return forbidden(c);
      if (!credential) return unavailable(c);

      const relyingParty = resolvePasskeyRelyingParty(publicOrigin, c.req.url);
      const authenticationOptions = await generateAuthenticationOptions({
        rpID: relyingParty.rpID,
        allowCredentials: [{ id: credential.id }],
        userVerification: "required",
      });

      await writeChallenge(c, "authentication", authenticationOptions.challenge, relyingParty);
      return c.json(authenticationOptions);
    })
    .post("/login/verify", async (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return forbidden(c);
      if (!credential) return unavailable(c);
      if (!hasJsonContentType(c)) return unsupportedMediaType(c);

      const challenge = await consumeChallenge(c, "authentication");
      if (!challenge) return unauthorized(c);

      const body = await parseResponseBody(c);
      if (!body) return unauthorized(c);

      // 未知凭据明确 404，客户端可据此调用 Signal API。
      if (body.id !== credential.id) return notFound(c);

      try {
        const result = await verifier.verifyAuthentication({
          response: body as unknown as AuthenticationResponseJSON,
          expectedChallenge: challenge.challenge,
          expectedOrigin: challenge.origin,
          expectedRPID: challenge.rpID,
          credential: { id: credential.id, publicKey: credential.publicKey, counter: 0 },
          requireUserVerification: true,
        });
        if (!result.verified) return unauthorized(c);
      } catch {
        return unauthorized(c);
      }

      await options.session.set(c, `passkey:${username}`);
      return c.json({ authenticated: true });
    });
};

export type PasskeyRoutes = ReturnType<typeof createPasskeyRoutes>;
