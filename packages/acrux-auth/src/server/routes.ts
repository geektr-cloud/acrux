import { Hono, type Context } from "hono";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";
import * as client from "openid-client";
import { sanitizeNext } from "../next";
import type { AuthIdentity, AuthProviderPublic } from "./identity";
import { publicProvider } from "./identity";
import type { AuthProviderDefinition } from "./provider";

const DEFAULT_TRANSACTION_COOKIE = "__Host-acrux_oidc_tx";
const TRANSACTION_VALUE_PREFIX = "tx1.";
const TRANSACTION_MAX_AGE_SECONDS = 600;
const TRANSACTION_MAX_AGE_MS = TRANSACTION_MAX_AGE_SECONDS * 1000;
const TRANSACTION_CLOCK_SKEW_MS = 60_000;
const MAX_PROVIDER_ERROR_CHARACTERS = 128;
const MAX_PROVIDER_DESCRIPTION_CHARACTERS = 512;

const stripControlCharacters = (value: string): string => {
  let result = "";
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code > 0x1f && code !== 0x7f) result += character;
  }
  return result;
};

const sanitizeProviderText = (value: string | undefined, maxCharacters: number): string | undefined => {
  if (!value) return undefined;
  const cleaned = stripControlCharacters(value).trim();
  if (!cleaned) return undefined;
  const truncated = [...cleaned].slice(0, maxCharacters).join("").trim();
  return truncated || undefined;
};

const defaultErrorRedirect = (description?: string): string => {
  const params = new URLSearchParams({ error: "oidc_failed" });
  if (description) params.set("error_description", description);
  return `/login?${params.toString()}`;
};

const transactionCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "Lax",
  path: "/",
} as const;

interface OidcTransaction {
  provider: string;
  state: string;
  codeVerifier: string;
  nonce?: string;
  next: string;
  /** 服务端签发时间（epoch ms），用于 cookie Max-Age 之外的二次有效期校验。 */
  iat: number;
}

export interface OidcSuccessContext {
  c: Context;
  provider: AuthProviderPublic;
  identity: AuthIdentity;
  next: string;
}

export interface OidcErrorContext {
  c: Context;
  provider?: AuthProviderPublic;
  code: "oidc_failed";
  /** 内部异常，仅用于服务端日志；不要拼进 URL。 */
  error: unknown;
  next: string;
  /** 仅来自授权回调 query 的 OAuth error，已去控制字符并截断。 */
  providerError?: string;
  /**
   * 仅来自授权回调 query 的 OAuth error_description，已去控制字符、trim、截断到 512 字符。
   * 这是 IdP 文本，只能按纯文本展示，不能当 HTML。
   */
  providerErrorDescription?: string;
}

export interface OidcRoutesOptions {
  providers: Record<string, AuthProviderDefinition>;
  /** 事务 cookie 的 HMAC 密钥。可用 app session secret，但必须显式传入。 */
  secret: string;
  transactionCookieName?: string;
  /** 生产环境显式配置，例如 `https://acrux.example.com`；未配置时使用当前请求 origin。 */
  publicOrigin?: string;
  /** 路由挂载路径，例如 `/api/auth/oidc`；未配置时从当前 start 路径推导。 */
  mountPath?: string;
  /** 必须由 app 决定 session / allowlist / redirect；返回 Response 时用 `c` 构造。 */
  onSuccess: (context: OidcSuccessContext) => Response | Promise<Response>;
  /**
   * 可选错误处理；默认重定向到 `/login?error=oidc_failed`。
   * 覆盖时必须像 `onSuccess` 一样用 `c` 构造 Response，以保留事务 cookie 清理头。
   */
  onError?: (context: OidcErrorContext) => Response | Promise<Response>;
  /** 自定义安全错误重定向；必须包含自己的 query。 */
  errorRedirect?: string;
}

const parseTransaction = (value: string | false | undefined): OidcTransaction | undefined => {
  if (typeof value !== "string" || !value.startsWith(TRANSACTION_VALUE_PREFIX)) return undefined;
  try {
    const parsed: unknown = JSON.parse(value.slice(TRANSACTION_VALUE_PREFIX.length));
    if (!parsed || typeof parsed !== "object") return undefined;
    const record = parsed as Record<string, unknown>;
    if (
      typeof record.provider !== "string" ||
      typeof record.state !== "string" ||
      typeof record.codeVerifier !== "string" ||
      typeof record.iat !== "number" ||
      !Number.isFinite(record.iat)
    ) {
      return undefined;
    }
    return {
      provider: record.provider,
      state: record.state,
      codeVerifier: record.codeVerifier,
      nonce: typeof record.nonce === "string" ? record.nonce : undefined,
      next: sanitizeNext(typeof record.next === "string" ? record.next : undefined),
      iat: record.iat,
    };
  } catch {
    return undefined;
  }
};

/**
 * OIDC / OAuth2 路由：
 * `GET /providers`、`GET /:provider/start`、`GET /:provider/callback`。
 *
 * 授权码 + S256 PKCE + state 始终启用；OIDC provider 额外强制 nonce。
 * 事务保存在 signed HttpOnly cookie，provider 绑定，callback 读取后立即删除。
 */
export const createOidcRoutes = (options: OidcRoutesOptions) => {
  if (!options.secret) throw new Error("createOidcRoutes: secret is required");

  const { providers, onSuccess } = options;
  const transactionCookieName = options.transactionCookieName ?? DEFAULT_TRANSACTION_COOKIE;
  const customErrorRedirect = options.errorRedirect;
  const publicOrigin = options.publicOrigin ? new URL(options.publicOrigin).origin : undefined;
  const mountPath = options.mountPath?.replace(/\/+$/, "");

  for (const provider of Object.values(providers)) {
    if (!provider.redirectUri) continue;
    const redirectUrl = new URL(provider.redirectUri);
    if (redirectUrl.search || redirectUrl.hash) {
      throw new Error(`createOidcRoutes: provider "${provider.id}" redirectUri must not contain query or hash`);
    }
  }

  const fail = async (context: OidcErrorContext): Promise<Response> => {
    if (options.onError) return options.onError(context);
    // 自定义 errorRedirect 保持原样；默认值才附上授权回调的 description。
    const location = customErrorRedirect ?? defaultErrorRedirect(context.providerErrorDescription);
    return context.c.redirect(location, 302);
  };

  const resolveRedirectUri = (c: Context, provider: AuthProviderDefinition): string => {
    if (provider.redirectUri) return provider.redirectUri;

    const requestUrl = new URL(c.req.url);
    const callbackPath = mountPath
      ? `${mountPath}/${provider.id}/callback`
      : requestUrl.pathname.replace(/\/start$/, "/callback");

    return new URL(callbackPath, publicOrigin ?? requestUrl.origin).href;
  };

  return new Hono()
    .get("/providers", (c) => c.json(Object.values(providers).map((provider) => publicProvider(provider))))
    .get("/:provider/start", async (c) => {
      const provider = providers[c.req.param("provider")];
      const next = sanitizeNext(c.req.query("next"));
      if (!provider) {
        return fail({ c, code: "oidc_failed", error: new Error("Unknown auth provider"), next });
      }

      try {
        const config = await provider.getConfiguration();
        const redirectUri = resolveRedirectUri(c, provider);
        const state = client.randomState();
        const codeVerifier = client.randomPKCECodeVerifier();
        const codeChallenge = await client.calculatePKCECodeChallenge(codeVerifier);
        const nonce = provider.usesOidc ? client.randomNonce() : undefined;

        const parameters: Record<string, string> = {
          redirect_uri: redirectUri,
          scope: provider.scopes.join(" "),
          state,
          code_challenge: codeChallenge,
          code_challenge_method: "S256",
        };
        if (nonce) parameters.nonce = nonce;

        const authorizationUrl = client.buildAuthorizationUrl(config, parameters);
        const transaction: OidcTransaction = {
          provider: provider.id,
          state,
          codeVerifier,
          nonce,
          next,
          iat: Date.now(),
        };

        await setSignedCookie(
          c,
          transactionCookieName,
          `${TRANSACTION_VALUE_PREFIX}${JSON.stringify(transaction)}`,
          options.secret,
          {
            ...transactionCookieOptions,
            maxAge: TRANSACTION_MAX_AGE_SECONDS,
          },
        );

        return c.redirect(authorizationUrl.href, 302);
      } catch (error) {
        return fail({ c, provider: publicProvider(provider), code: "oidc_failed", error, next });
      }
    })
    .get("/:provider/callback", async (c) => {
      const provider = providers[c.req.param("provider")];
      if (!provider) {
        // 未知 provider 的 callback 可能混入其它 provider 的 tx cookie，不能删除它。
        return fail({
          c,
          code: "oidc_failed",
          error: new Error("Unknown auth provider"),
          next: "/",
        });
      }

      let raw: string | false | undefined;
      try {
        raw = await getSignedCookie(c, options.secret, transactionCookieName);
      } catch {
        raw = undefined;
      }
      // 单次使用：读取后立即删除，无论后续校验是否通过。
      deleteCookie(c, transactionCookieName, transactionCookieOptions);

      const transaction = parseTransaction(raw);
      if (!transaction || transaction.provider !== provider.id) {
        return fail({
          c,
          provider: publicProvider(provider),
          code: "oidc_failed",
          error: new Error("Missing or mismatched OIDC transaction"),
          next: transaction?.next ?? "/",
        });
      }

      const age = Date.now() - transaction.iat;
      if (age > TRANSACTION_MAX_AGE_MS || age < -TRANSACTION_CLOCK_SKEW_MS) {
        return fail({
          c,
          provider: publicProvider(provider),
          code: "oidc_failed",
          error: new Error("OIDC transaction has expired"),
          next: transaction.next,
        });
      }

      if (provider.usesOidc && !transaction.nonce) {
        return fail({
          c,
          provider: publicProvider(provider),
          code: "oidc_failed",
          error: new Error("OIDC transaction is missing nonce"),
          next: transaction.next,
        });
      }

      const rawProviderError = c.req.query("error");
      if (rawProviderError) {
        // 错误回调跳过 token exchange，因此必须在这里自行完成 state 绑定校验。
        if (c.req.query("state") !== transaction.state) {
          return fail({
            c,
            provider: publicProvider(provider),
            code: "oidc_failed",
            error: new Error("Authorization error callback state mismatch"),
            next: transaction.next,
          });
        }

        return fail({
          c,
          provider: publicProvider(provider),
          code: "oidc_failed",
          error: new Error("Authorization server returned an error"),
          next: transaction.next,
          providerError: sanitizeProviderText(rawProviderError, MAX_PROVIDER_ERROR_CHARACTERS),
          providerErrorDescription: sanitizeProviderText(
            c.req.query("error_description"),
            MAX_PROVIDER_DESCRIPTION_CHARACTERS,
          ),
        });
      }

      let identity: AuthIdentity;
      try {
        const config = await provider.getConfiguration();
        const checks: client.AuthorizationCodeGrantChecks = {
          pkceCodeVerifier: transaction.codeVerifier,
          expectedState: transaction.state,
          idTokenExpected: provider.usesOidc,
        };
        if (provider.usesOidc) checks.expectedNonce = transaction.nonce;

        const callbackUrl = new URL(c.req.url);
        const exchangeUrl = new URL(resolveRedirectUri(c, provider));
        exchangeUrl.search = callbackUrl.search;
        exchangeUrl.hash = "";

        const tokens = await client.authorizationCodeGrant(config, exchangeUrl, checks);
        const accessToken = tokens.access_token;
        if (!accessToken) throw new Error("Authorization server did not return an access token");

        identity = await provider.resolveIdentity({
          config,
          tokens,
          claims: tokens.claims(),
          accessToken,
        });
      } catch (error) {
        return fail({ c, provider: publicProvider(provider), code: "oidc_failed", error, next: transaction.next });
      }

      return onSuccess({
        c,
        provider: publicProvider(provider),
        identity,
        next: transaction.next,
      });
    });
};

export type OidcRoutes = ReturnType<typeof createOidcRoutes>;
