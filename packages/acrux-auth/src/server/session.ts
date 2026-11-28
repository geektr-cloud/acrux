import type { Context } from "hono";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";

const DEFAULT_COOKIE_NAME = "__Host-acrux_session";
const DEFAULT_MAX_AGE = 60 * 60 * 24 * 7;
const SESSION_VALUE_PREFIX = "s1.";

export interface AuthSessionOptions {
  /** HMAC 签名密钥。显式注入，不读取 cloudflare:workers。 */
  secret: string;
  /** 默认 `__Host-acrux_session`（要求 Secure + Path=/ + 无 Domain）。 */
  cookieName?: string;
  /** 秒；默认 7 天。 */
  maxAge?: number;
}

/**
 * 基于 Hono signed cookie 的会话。
 *
 * cookie 值只保存应用传入的 opaque identity（例如 username 或 session id），
 * 不保存 access token / refresh token / ID token。
 */
export interface AuthSession {
  readonly cookieName: string;
  set(c: Context, identity: string): Promise<void>;
  get(c: Context): Promise<string | undefined>;
  clear(c: Context): void;
}

export const createAuthSession = (options: AuthSessionOptions): AuthSession => {
  const { secret, cookieName = DEFAULT_COOKIE_NAME, maxAge = DEFAULT_MAX_AGE } = options;
  if (!secret) throw new Error("createAuthSession: secret is required");

  const cookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
  } as const;

  return {
    cookieName,
    async set(c, identity) {
      if (!identity) throw new Error("createAuthSession: identity must not be empty");
      await setSignedCookie(c, cookieName, `${SESSION_VALUE_PREFIX}${identity}`, secret, {
        ...cookieOptions,
        maxAge,
      });
    },
    async get(c) {
      const value = await getSignedCookie(c, secret, cookieName);
      if (typeof value !== "string" || !value.startsWith(SESSION_VALUE_PREFIX)) return undefined;
      return value.slice(SESSION_VALUE_PREFIX.length) || undefined;
    },
    clear(c) {
      deleteCookie(c, cookieName, cookieOptions);
    },
  };
};
