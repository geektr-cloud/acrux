import type { Context } from "hono";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";

const DEFAULT_COOKIE_NAME = "__Host-acrux_session";
const DEFAULT_MAX_AGE = 60 * 60 * 24 * 7;
const SESSION_VALUE_PREFIX = "s2.";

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
 * cookie 值保存应用传入的 opaque identity（例如 username 或 session id）及签发/过期时间，
 * 不保存 access token / refresh token / ID token。
 */
export interface AuthSession {
  readonly cookieName: string;
  set(c: Context, identity: string): Promise<void>;
  get(c: Context): Promise<string | undefined>;
  clear(c: Context): void;
}

const parseTimestamp = (value: string): number | undefined => {
  if (!/^\d+$/.test(value)) return undefined;
  const timestamp = Number(value);
  return Number.isSafeInteger(timestamp) ? timestamp : undefined;
};

const parseSessionIdentity = (value: string): string | undefined => {
  if (!value.startsWith(SESSION_VALUE_PREFIX)) return undefined;
  const iatEnd = value.indexOf(".", SESSION_VALUE_PREFIX.length);
  if (iatEnd < 0) return undefined;
  const expEnd = value.indexOf(".", iatEnd + 1);
  if (expEnd < 0) return undefined;

  const iat = parseTimestamp(value.slice(SESSION_VALUE_PREFIX.length, iatEnd));
  const exp = parseTimestamp(value.slice(iatEnd + 1, expEnd));
  const identity = value.slice(expEnd + 1);
  if (iat === undefined || exp === undefined || exp <= iat || !identity) return undefined;
  if (Math.floor(Date.now() / 1000) >= exp) return undefined;
  return identity;
};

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
      const iat = Math.floor(Date.now() / 1000);
      const exp = iat + maxAge;
      await setSignedCookie(c, cookieName, `${SESSION_VALUE_PREFIX}${iat}.${exp}.${identity}`, secret, {
        ...cookieOptions,
        maxAge,
      });
    },
    async get(c) {
      let value: string | false | undefined;
      try {
        value = await getSignedCookie(c, secret, cookieName);
      } catch {
        return undefined;
      }
      return typeof value === "string" ? parseSessionIdentity(value) : undefined;
    },
    clear(c) {
      deleteCookie(c, cookieName, cookieOptions);
    },
  };
};
