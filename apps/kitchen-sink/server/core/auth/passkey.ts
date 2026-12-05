import { env } from "cloudflare:workers";
import { createPasskeyCredentialStore, createPasskeyRoutes } from "@geektr.cloud/acrux-auth/server";
import { authSecret, authSession } from "./session";

// wrangler types 把空字符串占位推成字面量类型；显式收宽，生产值由 vars / secret 覆盖。
const credentialId: string = env.PASSKEY_CREDENTIAL_ID;
const publicKey: string = env.PASSKEY_PUBLIC_KEY;
const initialPublicKey: string = env.INITIAL_PUBLIC_KEY;

/** 静态单凭据：两个 env 都有值才启用登录；缺省时仍可注册，`GET /status` 为 false。 */
const credential = credentialId && publicKey ? { id: credentialId, publicKey } : undefined;

/**
 * per-isolate 凭据集合：静态 `PASSKEY_*` 作为 seed，PGP 授权注册通过的凭据
 * 由 pubkey 路由在运行时 `add`。不落库，Worker 重启 / 部署更新 / isolate 漂移后失效。
 */
export const passkeyStore = createPasskeyCredentialStore(credential);

/**
 * Passkey 路由：`GET /status`、`POST /register/options|verify`、`POST /login/options|verify`。
 *
 * 只有配置了 `INITIAL_PUBLIC_KEY`（PGP 信任起点）才允许匿名 attestation 注册；
 * 匿名 verify 只返回 `{ id, public_key }`，不写 session、不自动加入凭据集合。
 */
export const passkeyRoutes = createPasskeyRoutes({
  rpName: "Memos",
  username: env.INITIAL_USER || "root",
  session: authSession,
  secret: authSecret,
  publicOrigin: env.PUBLIC_ORIGIN || undefined,
  store: passkeyStore,
  allowAnonymousRegistration: Boolean(initialPublicKey),
});
