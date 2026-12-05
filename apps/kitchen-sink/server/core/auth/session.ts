import { env } from "cloudflare:workers";
import { createAuthSession } from "@geektr.cloud/acrux-auth/server";

/** OIDC 允许登录的唯一邮箱；小写归一后严格比较。 */
export const ALLOWED_EMAIL = "geektheripper@gmail.com";

/** userpass 密码，同时是 session 与 OIDC 事务 cookie 的 HMAC 密钥；必填，空值由 createAuthSession 拒绝。 */
export const initialPassword = env.INITIAL_PASSWORD;
export const authSecret = initialPassword;

export const authSession = createAuthSession({ secret: authSecret });
