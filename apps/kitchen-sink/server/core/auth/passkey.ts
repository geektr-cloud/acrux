import { env } from "cloudflare:workers";
import { createPasskeyRoutes } from "@acrux/auth/server";
import { authSecret, authSession } from "./session";

// wrangler types 把空字符串占位推成字面量类型；显式收宽，生产值由 vars / secret 覆盖。
const credentialId: string = env.PASSKEY_CREDENTIAL_ID;
const publicKey: string = env.PASSKEY_PUBLIC_KEY;

/** 单凭据手动配置：两个 env 都有值才启用登录；缺省时仍可注册，`GET /status` 为 false。 */
const credential = credentialId && publicKey ? { id: credentialId, publicKey } : undefined;

/** Passkey 路由：`GET /status`、`POST /register/options|verify`、`POST /login/options|verify`。 */
export const passkeyRoutes = createPasskeyRoutes({
  rpName: "Memos",
  username: env.INITIAL_USER || "root",
  session: authSession,
  secret: authSecret,
  publicOrigin: env.PUBLIC_ORIGIN || undefined,
  credential,
});
