import { env } from "cloudflare:workers";
import {
  cloudflare,
  createOidcRoutes,
  createUserPassRoutes,
  defineAuthProviders,
  sanitizeNext,
  type AuthProviderDefinition,
} from "@geektr.cloud/acrux-auth/server";
import { ALLOWED_EMAIL, authSession, authSecret, initialPassword } from "./session";

/** 只对 OIDC start 路径记录诊断；callback 不记录内部异常。 */
const isOidcStartUrl = (url: string): boolean => /^\/api\/auth\/oidc\/[^/]+\/start$/.test(new URL(url).pathname);

/** 与包默认行为一致：安全错误码 + 可选的 IdP 纯文本描述。 */
const oidcErrorRedirect = (description?: string): string => {
  const params = new URLSearchParams({ error: "oidc_failed" });
  if (description) params.set("error_description", description);
  return `/login?${params.toString()}`;
};

/** Error 记录 name / message；Response cause 只补 status / url；非 Error 只记录类型名或 Unknown。 */
const describeStartError = (error: unknown): string => {
  if (!(error instanceof Error)) {
    const kind = error === null ? "null" : typeof error === "object" ? "Unknown" : typeof error;
    return `name=${kind}`;
  }
  let detail = `name=${error.name} message=${error.message}`;
  // discovery 是公开 metadata 请求；只读 status / url，不碰 body / headers / 其它 cause。
  if (error.cause instanceof Response) {
    detail += ` status=${error.cause.status} url=${error.cause.url}`;
  }
  return detail;
};

/** userpass 路由：`POST /login`、`POST /logout`、`GET /me`。 */
export const authRoutes = createUserPassRoutes({
  username: env.INITIAL_USER || "root",
  password: initialPassword,
  session: authSession,
  // 与 oidcRoutes 一致：生产显式 origin，本地缺失时使用当前请求 origin。
  publicOrigin: env.PUBLIC_ORIGIN || undefined,
  // 只写 opaque identity，不把用户名之外的凭据放进 cookie。
  sessionIdentity: (username) => `userpass:${username}`,
});

const oidcProviders: Record<string, AuthProviderDefinition> = {};
if (env.CLOUDFLARE_ACCESS_TEAM_DOMAIN && env.CLOUDFLARE_ACCESS_CLIENT_ID && env.CLOUDFLARE_ACCESS_CLIENT_SECRET) {
  oidcProviders.cloudflare = cloudflare({
    teamDomain: env.CLOUDFLARE_ACCESS_TEAM_DOMAIN,
    clientId: env.CLOUDFLARE_ACCESS_CLIENT_ID,
    clientSecret: env.CLOUDFLARE_ACCESS_CLIENT_SECRET,
  });
}

/** OIDC 路由：`GET /providers`、`GET /:provider/start`、`GET /:provider/callback`。 */
export const oidcRoutes = createOidcRoutes({
  providers: defineAuthProviders(oidcProviders),
  secret: authSecret,
  // 生产显式配置；本地缺失时使用当前请求 origin。
  publicOrigin: env.PUBLIC_ORIGIN || undefined,
  mountPath: "/api/auth/oidc",
  onSuccess: async ({ c, identity, next }) => {
    if ((identity.email ?? "").toLowerCase() !== ALLOWED_EMAIL) {
      return c.redirect("/login?error=forbidden", 302);
    }
    // 身份键是 provider + subject；session 只存 opaque identity。
    await authSession.set(c, `${identity.provider}:${identity.subject}`);
    return c.redirect(sanitizeNext(next), 302);
  },
  onError: ({ c, provider, error, providerErrorDescription }) => {
    // 仅 start 阶段记录；不打印 cause / stack / headers / cookies / env / query / token。
    if (isOidcStartUrl(c.req.url)) {
      console.error(`[auth-oidc-start] provider=${provider?.id ?? "unknown"} ${describeStartError(error)}`);
    }
    return c.redirect(oidcErrorRedirect(providerErrorDescription), 302);
  },
});
