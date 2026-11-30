# @acrux/auth

认证 UI 与 Hono 服务端工具：userpass、signed session、OIDC / OAuth provider 路由、Passkey（WebAuthn）。

source-only 包：`exports` 直接指向 `src/`，没有 `dist` 或构建步骤。前端默认组件直接依赖并值导入同为 source-only 的 `@acrux/ui`，不需要先构建 UI 包；`@acrux/auth/server` 不导入 Vue 组件或 `@acrux/ui`，服务端入口不会进入 UI 模块图。

## 安装与 import 边界

```bash
# 本仓库 workspace 内：
pnpm --filter <app> add @acrux/auth@workspace:*
```

```ts
// 前端：只导出 Vue 组件、Passkey 流程、sanitizeNext 与公开类型，不会拖入 Hono / openid-client / Node runtime。
import {
  AuthLogin,
  authenticatePasskey,
  getPasskeyStatus,
  registerPasskey,
  sanitizeNext,
  supportsPasskeys,
  type AuthLoginProvider,
} from "@acrux/auth";

// 服务端：Hono、session、userpass、OIDC / OAuth、Passkey 工具。
import {
  createAuthSession,
  createOidcRoutes,
  createPasskeyRoutes,
  createRequireAuth,
  createUserPassRoutes,
  cloudflare,
  customOidc,
  defineAuthProviders,
  github,
  google,
} from "@acrux/auth/server";
```

不要从根入口导入服务端 API；`./server` 也不应被 SPA 代码引用。`sanitizeNext` 在根入口和 `./server` 同时导出，SPA 不需要复制一份。

## 前端 `AuthLogin`

```vue
<script setup lang="ts">
import { ref } from "vue";
import { AuthLogin, type AuthLoginProvider } from "@acrux/auth";

const username = ref("root");
const password = ref("");
const loading = ref(false);
const error = ref<string | null>(null);

const providers: AuthLoginProvider[] = [
  { id: "github", label: "GitHub", href: "/api/auth/oidc/github/start?next=/dashboard" },
  { id: "google", label: "Google", href: "/api/auth/oidc/google/start?next=/dashboard" },
];

const login = async (payload: { username: string; password: string }) => {
  loading.value = true;
  error.value = null;
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) error.value = "用户名或密码错误";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <AuthLogin
    v-model:username="username"
    v-model:password="password"
    :loading="loading"
    :error="error"
    :providers="providers"
    @submit="login"
  >
    <!-- 密码表单区域内的附加内容，例如 Cloudflare Access OIDC 按钮 -->
    <template #userpass>
      <a href="/api/auth/oidc/cloudflare/start?next=/dashboard">使用 Cloudflare 登录</a>
    </template>
  </AuthLogin>
</template>
```

### Props

| prop                                                               | 默认值                      | 说明                                       |
| ------------------------------------------------------------------ | --------------------------- | ------------------------------------------ |
| `v-model:username`                                                 | `""`                        | 用户名；根默认由 app 显式传入（如 `root`） |
| `v-model:password`                                                 | `""`                        | 密码                                       |
| `loading` / `disabled`                                             | `false`                     | 禁止重复提交                               |
| `error`                                                            | `null`                      | 服务端错误文案，渲染为 `role="alert"`      |
| `title` / `description`                                            | 登录 / 使用用户名和密码登录 | 文案                                       |
| `usernameLabel` / `passwordLabel` / `submitLabel` / `loadingLabel` | 中文默认值                  | 文案                                       |
| `providers`                                                        | `[]`                        | 只含 `{ id, label, href }` 的安全 DTO      |
| `name`                                                             | `auth`                      | 表单 name / id 前缀                        |

`submit` 事件参数是 `{ username, password }`。provider 使用 `href` 做原生站内跳转，不依赖 router 或 app store。

### Slots

所有结构都带 `data-slot`，默认表单仍可用；插槽是覆盖点，不是只能整套重写的黑盒。

| slot                         | 作用域                                                  | fallback                                   |
| ---------------------------- | ------------------------------------------------------- | ------------------------------------------ |
| `before` / `after`           | —                                                       | 卡片外的前后内容                           |
| `header`                     | —                                                       | 包含下面 `title` / `description` 的 header |
| `title` / `description`      | —                                                       | 默认 `h1` / 说明文字                       |
| `error`                      | `{ message }`                                           | 错误提示                                   |
| `username`                   | `{ id, fieldName, value, setValue, disabled, invalid }` | label + input                              |
| `password`                   | 同上                                                    | label + current-password input             |
| `userpass`                   | `{ loading, disabled }`                                 | 密码字段与提交按钮之间的附加区域           |
| `userpass-actions`           | `{ loading, disabled }`                                 | 默认提交按钮；自定义时保留 `type="submit"` |
| `separator`                  | —                                                       | 分隔线                                     |
| `providers`                  | —                                                       | 整个 provider 区块                         |
| `provider`                   | `{ provider, index }`                                   | `ul > li > a` 单项                         |
| `footer`                     | —                                                       | 卡片底部                                   |
| `before-form` / `after-form` | —                                                       | 表单前后                                   |

默认样式使用语义 token（`bg-card`、`border-border`、`text-muted-foreground` 等）、方角与紧凑密度。根元素支持 `class` 透传。

错误容器始终挂载为 `role="alert"`，无错误时为空且不占 margin；初始 `error`（例如 OIDC callback 返回）或 `error` 从空变为非空时，组件会在 `nextTick` 后聚焦该容器，方便读屏与键盘用户感知。错误文案始终按纯文本渲染。

### Tailwind source 扫描

如果 app 的 Tailwind 没有自动扫描 workspace package 源码，需要由 app 同时显式扫描认证组件与其实际使用的 UI 组件源码：

```css
@source "../../../../packages/acrux-auth/src";
@source "../../../../packages/acrux-ui/src";
```

两条 `@source` 都需要；只扫描 auth 会漏掉 `@acrux/ui` 内部的样式类。路径按 app CSS 文件位置调整。本包不改任何 app CSS。

## 服务端 session

```ts
import { createAuthSession } from "@acrux/auth/server";

const session = createAuthSession({
  secret: env.INITIAL_PASSWORD, // 显式注入，不 import cloudflare:workers
  cookieName: "__Host-acrux_session", // 默认值
  maxAge: 60 * 60 * 24 * 7,
});

await session.set(c, "user:01H..."); // 只存 opaque identity
const identity = await session.get(c);
session.clear(c);
```

- signed cookie：`HttpOnly; Secure; SameSite=Lax; Path=/`。
- 默认名以 `__Host-` 开头。
- 不保存 access token / refresh token / ID token。
- cookie 值内部带 `s1.` 版本/用途前缀；没有该前缀的 signed value 一律拒绝。旧版本 session 会失效，需要重新登录。
- OIDC transaction 使用独立的 `tx1.` 前缀。Hono signed cookie 只签 value、不绑 cookie 名，因此两个方向都必须做用途隔离，防止把匿名 tx 改名成 session 绕过登录。

`createRequireAuth(session, { allowRead: true })` 可用于 app 自己的权限层：`GET` / `HEAD` 未登录放行，写请求返回 401；通过后 identity 在 `c.get("authIdentity")`。`session.get` 本身也公开，便于 app 实现更细规则。

## userpass

```ts
import { createUserPassRoutes } from "@acrux/auth/server";

app.route(
  "/api/auth",
  createUserPassRoutes({
    username: env.ADMIN_USERNAME,
    password: env.ADMIN_PASSWORD,
    session,
    // 反向代理内部 Host 与公开 origin 不同时配置。
    publicOrigin: env.PUBLIC_ORIGIN,
  }),
);
```

| 方法   | 路径      | 行为                                                |
| ------ | --------- | --------------------------------------------------- |
| `POST` | `/login`  | `{ authenticated: true, username }`，成功写 session |
| `POST` | `/logout` | `{ authenticated: false }`，清 cookie               |
| `GET`  | `/me`     | `{ authenticated: boolean, username? }`             |

`username` / `password` 都有 zod 非空校验。凭据错误统一 401，不暴露是用户名还是密码错误。可以传 `sessionIdentity(username)` 把用户名映射成自定义 opaque session identity。

- `/login` 只接受 `application/json`（允许带 charset），其他 Content-Type 返回 415。
- `/login` 与 `/logout` 如果带 `Origin`，优先与 `publicOrigin` 的 origin 比较；未配置 `publicOrigin` 时回退请求 URL 的 origin，不一致返回 403。反向代理内部 Host 与公开 Origin 不同时，传 `publicOrigin: "https://public.example"`；非法 `publicOrigin` 会在 `createUserPassRoutes` 启动时抛错。没有 `Origin` 时允许 curl 等非浏览器客户端。
- 本包不内置登录限流。生产环境应在边缘（WAF / rate limit / 网关）对登录端点限流，不要把这层保护当成已内置。

## Passkey

单凭据、纯流程验证的 WebAuthn 支持：注册要求已有 session，登录成功写 `passkey:<username>` session。不做凭据管理 CRUD、多用户绑定、conditional UI 或自动登录。

### 服务端

```ts
import { createPasskeyRoutes } from "@acrux/auth/server";

app.route(
  "/api/auth/passkey",
  createPasskeyRoutes({
    rpName: "Acrux",
    username: env.INITIAL_USER,
    session,
    secret: env.INITIAL_PASSWORD,
    publicOrigin: env.PUBLIC_ORIGIN,
    // 首次没有凭据时不传；用注册结果写入 env 后再传入。
    credential:
      env.PASSKEY_CREDENTIAL_ID && env.PASSKEY_PUBLIC_KEY
        ? { id: env.PASSKEY_CREDENTIAL_ID, publicKey: env.PASSKEY_PUBLIC_KEY }
        : undefined,
  }),
);
```

| 方法   | 路径                | 说明                                                           |
| ------ | ------------------- | -------------------------------------------------------------- |
| `GET`  | `/status`           | `{ enabled: boolean }`；不返回 credential id / public key      |
| `POST` | `/register/options` | 必须已登录且同源；生成注册选项，写注册挑战                     |
| `POST` | `/register/verify`  | 校验注册响应，返回 `{ id, public_key }`                        |
| `POST` | `/login/options`    | 无 session 要求，但校验同源；未配置凭据返回 503                |
| `POST` | `/login/verify`     | 校验断言；凭据 id 不匹配返回 404，其他失败 401，成功写 session |

- `credential` 缺省时注册仍可用，`GET /status` 为 `false`，登录端点返回 503。404 只保留给认证断言的 `credential.id` 不匹配。单实例只有一把凭据。
- 注册 `user.name` / `user.displayName` 非空；`attestationType: "none"`，`userVerification: "required"`，`residentKey: "discouraged"`（非 discoverable），已配置凭据会进入 `excludeCredentials`。
- `expectedOrigin` 是 `publicOrigin`（未配置则为请求 origin）的完整 origin；RP ID 是它的 hostname，不含端口。生产配置 `publicOrigin`；本地经 Vite 代理时把 `publicOrigin` 设为浏览器地址 `http://localhost:5173`，否则会按内部请求 origin 校验而失败。
- 挑战放在签名 `HttpOnly; Secure; SameSite=Lax; Path=/` cookie，默认名 `__Host-acrux_passkey`，值带 `pk1.` 用途前缀，绑定 mode、identity（仅注册）、origin、rpID 与 `iat`，5 分钟有效，读取后立即删除。`pk1.` 与 session `s1.`、OIDC `tx1.` 不能互换。
- 启动时校验 `credential.id` 是非空、canonical、未填充 base64url 且长度模 4 不为 1；`publicKey` 还必须能由 `@simplewebauthn/server` helper 解码为合法 COSE 公钥，否则立即抛错。
- `/register/verify` 与 `/login/verify` 只接受 `application/json`（允许 charset），其他 Content-Type 返回 415；两个 options 端点没有请求体，不要求 Content-Type。
- 注册挑战绑定发起时的 opaque session identity；换 session 后校验失败。
- 登录不信任客户端的 `publicKey` / `counter` / `transports` / `userHandle`，只用 env 中的公钥与固定 `counter: 0`。
- 所有 POST 带 `Origin` 时必须同源；没有 `Origin` 的 curl 等客户端放行，与 userpass 一致。

### 前端

```ts
import { authenticatePasskey, getPasskeyStatus, registerPasskey, supportsPasskeys } from "@acrux/auth";

if (await supportsPasskeys()) {
  // 注册：调用方必须已登录。
  const credential = await registerPasskey();
  console.log(credential.id, credential.public_key); // 写入 env

  // 登录：成功后服务端已写 session；app 再刷新自己的登录态。
  await authenticatePasskey();
}

console.log(await getPasskeyStatus()); // { enabled: boolean }
```

- 默认 `basePath` 为同源 `/api/auth/passkey`，可传 `{ basePath }` 覆盖。
- `registerPasskey` / `authenticatePasskey` 内部完成 options → 原生 `navigator.credentials` → verify；非 2xx 抛带 `status` 的 `PasskeyRequestError`，不透传服务端响应体。
- 浏览器使用原生 `PublicKeyCredential.parseCreationOptionsFromJSON` / `parseRequestOptionsFromJSON` / `credential.toJSON()`；`webauthn-polyfills` 作为模块副作用提供旧浏览器 fallback。不引入 `@simplewebauthn/browser`。
- `supportsPasskeys` 只检查 secure context、`navigator.credentials` 与 parse 方法（原生或 polyfill）；不读取 `getClientCapabilities` 的能力位，因此没有平台认证器时仍不会隐藏 USB / NFC 安全密钥入口。`NotAllowedError` / `AbortError` 原样抛出，由 UI 决定文案。
- 只有登录 verify 明确返回 404 时才 feature-detect 并调用 `signalUnknownCredential`；注册流程不标记刚注册成功的凭据。

### env 与手动流程

```dotenv
PASSKEY_CREDENTIAL_ID="<register 返回的 id>"
PASSKEY_PUBLIC_KEY="<register 返回的 public_key，未填充 base64url COSE>"
```

1. 先部署带 session / userpass 的版本，不配置 `credential`，确认 `GET /api/auth/passkey/status` 为 `false`。
2. 用 userpass 或 OIDC 登录，调用 `registerPasskey()`，把页面显示的 `id` 与 `public_key` 写入 env。
3. 重新部署后 `status` 为 `true`；清除 session，调用 `authenticatePasskey()`，应写入 `passkey:<username>` session。
4. 轮换凭据时先移除 env 中的旧值，重新注册后再写入新值。

本地必须用 `http://localhost:<port>`；`127.0.0.1` 不是可用的 WebAuthn RP ID（浏览器会抛 `SecurityError`），即使它属于 secure context。生产必须 HTTPS。

### 限制

- 整个部署只有一把凭据，不提供注册管理、删除、重命名、多用户或多设备列表。
- `counter` 固定 0，明确不做克隆检测；不要把它当成高安全级别的唯一认证。
- 没有 KV 或其他服务端挑战存储：挑战靠签名 cookie + 读取即删实现浏览器侧单次使用，5 分钟内重放抓到的 cookie 不在防护范围内；登录断言本身仍绑定 challenge。
- 注册成功后不会自动更新 env，也不会自动让后续请求生效；需要重新配置部署。

## OIDC / OAuth

```ts
import { cloudflare, createOidcRoutes, customOidc, defineAuthProviders, github, google } from "@acrux/auth/server";

const providers = defineAuthProviders({
  github: github({
    clientId: env.GITHUB_CLIENT_ID,
    clientSecret: env.GITHUB_CLIENT_SECRET,
  }),
  google: google({
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
  }),
  cloudflare: cloudflare({
    teamDomain: env.CLOUDFLARE_ACCESS_TEAM_DOMAIN,
    clientId: env.CLOUDFLARE_ACCESS_CLIENT_ID,
    clientSecret: env.CLOUDFLARE_ACCESS_CLIENT_SECRET,
  }),
  company: customOidc({
    id: "company",
    issuer: "https://idp.example.com",
    clientId: env.COMPANY_CLIENT_ID,
    clientSecret: env.COMPANY_CLIENT_SECRET,
    scopes: ["openid", "profile", "email"],
  }),
});

app.route(
  "/api/auth/oidc",
  createOidcRoutes({
    providers,
    secret: env.INITIAL_PASSWORD,
    // 生产环境必须显式配置，避免信任 Host header。
    publicOrigin: "https://acrux.example.com",
    mountPath: "/api/auth/oidc",
    onSuccess: async ({ c, identity, next }) => {
      // identity.provider + identity.subject 是稳定身份键。
      // 按 allowlist 拒绝或写入 session 由 app 决定。
      await session.set(c, `${identity.provider}:${identity.subject}`);
      return c.redirect(next);
    },
    onError: async ({ c, error }) => {
      console.error("oidc failed", error); // 不要记录 token / claims
      return c.redirect("/login?error=oidc_failed");
    },
  }),
);
```

注册回调地址：

- GitHub：`https://acrux.example.com/api/auth/oidc/github/callback`
- Google：`https://acrux.example.com/api/auth/oidc/google/callback`
- Cloudflare Access OIDC：`https://acrux.example.com/api/auth/oidc/cloudflare/callback`
- Custom：`https://acrux.example.com/api/auth/oidc/company/callback`

本地开发可以不配 `publicOrigin`，会使用当前请求的 origin；生产环境应显式配置。`mountPath` 未配置时会从 start 请求路径推导 callback 路径，provider 级 `redirectUri` 可以完全覆盖，但必须是绝对 URL 且不能带 query / hash（`createOidcRoutes` 启动时会拒绝）。

callback 交换 token 时会重新用同一套 `resolveRedirectUri` 构造 exchange URL，只保留实际 callback 的 query（code / state / iss 等）并清空 hash，因此 `publicOrigin` 或 `provider.redirectUri` 与内部请求 Host 不同时，发给 token endpoint 的 `redirect_uri` 仍与 start 完全一致。`createOidcRoutes` 要求非空 `secret`。

### 路由

| 方法  | 路径                        | 说明                                              |
| ----- | --------------------------- | ------------------------------------------------- |
| `GET` | `/providers`                | 只返回 `[{ id, label }]`                          |
| `GET` | `/:provider/start?next=...` | 生成 state + S256 PKCE（OIDC 加 nonce）并跳转 IdP |
| `GET` | `/:provider/callback`       | 校验事务与授权码，成功后调用 `onSuccess`          |

- `next` 只接受单个 `/` 开头的站内路径；`//`、反斜杠、控制字符与超过 256 个 Unicode 字符的值回退到 `/`。
- 事务 cookie 为 signed `HttpOnly; Secure; SameSite=Lax; Path=/`，`Max-Age=600`，值带 `tx1.` 前缀并含服务端 `iat`；callback 除 cookie 过期外还会强制校验 600 秒有效期。绑定 provider，callback 读取后立即删除（无论后续校验是否通过）。
- 未知 provider 的 callback 不会删除当前正在进行的 tx cookie，避免跨 provider 误清理。
- 授权回调 query 带 `error` 时，在 transaction 与 provider 校验通过后直接失败，不再做 token exchange。回调 `state` 必须与 transaction 中的 state 严格一致；不匹配走无 description 的通用失败。默认重定向到 `/login?error=oidc_failed&error_description=<sanitized>`；description 只来自授权回调 query，去控制字符、trim、截断到 512 Unicode 字符并用 `URLSearchParams` 编码。内部 Error、token endpoint 响应与 claims 永远不会被透传。
- `onError` 会收到可选的 `providerError` / `providerErrorDescription`。自定义 `errorRedirect` 保持原样，不自动附加 description；需要自定义拼接时用 `onError` 并自行安全处理。
- OIDC 回调强制 `expectedNonce`；GitHub 没有 id_token，不伪造 OIDC claims。
- 失败默认重定向 `/login?error=oidc_failed`，不会把内部异常或 IdP 响应放进 URL。`onError` 可以覆盖，但 `error` 只用于服务端日志，且返回值必须像 `onSuccess` 一样用 `c` 构造 Response（否则会丢失事务 cookie 清理头）。
- `onSuccess` 返回的 Response 应由 `c` 构造（例如 `c.redirect` / `c.json`），以携带事务 cookie 的删除头。

### 内置 provider 行为

| constructor  | issuer                                                                   | 默认 scope             | identity                                                                                                                           |
| ------------ | ------------------------------------------------------------------------ | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `github`     | 手工 metadata（GitHub OAuth2）                                           | `read:user user:email` | `sub` = GitHub numeric id；只有 verified 记录自身带非空 email 才 `emailVerified: true`，public email 不会被标为已验证；无 id_token |
| `google`     | `https://accounts.google.com`                                            | `openid email profile` | 已验 ID token claims；缺 email 时 UserInfo 并校验 sub                                                                              |
| `cloudflare` | `https://<team>.cloudflareaccess.com/cdn-cgi/access/sso/oidc/<clientId>` | `openid email profile` | Access SaaS OIDC：验签 ID token claims 的 `sub` / email；email_verified / name / picture 可缺省；不是 `Cf-Access-Jwt-Assertion`    |
| `customOidc` | 可配                                                                     | `openid profile email` | ID token 验签；有 userinfo endpoint 时强制 sub 匹配                                                                                |

统一 identity：

```ts
interface AuthIdentity {
  provider: string;
  subject: string;
  email?: string;
  emailVerified?: boolean;
  name?: string;
  picture?: string;
}
```

身份键是 `provider + subject`，不按 email 自动合并账号。所有 provider 构造函数都支持 `id` / `label` / `scopes` / `redirectUri`；测试或特殊环境可以传 `configuration` 注入已构造的 openid-client `Configuration`，跳过 discovery（生产通常不需要）。

Cloudflare 登录走 **Access for SaaS OIDC**，不是 dashboard self-managed OAuth，也不读取 `Cf-Access-Jwt-Assertion`。`teamDomain` 可传 `team.cloudflareaccess.com` 或完整 `https://team.cloudflareaccess.com`（禁止 path / query / port / credentials），`clientId` 必须非空；issuer 精确为 `https://<team>.cloudflareaccess.com/cdn-cgi/access/sso/oidc/<clientId>`。discovery 只用于取得 endpoints，默认 scope 为 `openid email profile`，start 带 nonce，callback 验签 ID token；identity 只从 claims 取 `sub`（必需）/ email，email_verified / name / picture 可缺省，不调用 userinfo，也不请求 `/client/v4/user`。参考 [Cloudflare Access Generic OIDC SaaS 文档](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/saas-apps/generic-oidc-saas/)。

## 安全约束

- `secret` 必须是足够长的随机值；不要放进 SPA bundle。`createOidcRoutes` 拒绝空 secret。
- session cookie 只存 opaque identity；OIDC transaction 只存 state / codeVerifier / nonce / next / provider / iat。
- signed cookie value 做双向用途隔离：session 用 `s1.`，OIDC transaction 用 `tx1.`；改名重放会被拒绝。
- token 与 claims 不下发 SPA，也不写日志；`onSuccess` 只拿到规范化 identity。
- 授权回调的 `error_description` 可能包含 IdP 文本，只能作为纯文本展示，不要当可信 HTML 或拼进 HTML 属性。
- 授权码流程使用 S256 PKCE + state；OIDC 强制 nonce。
- 生产环境显式配置 `publicOrigin`，不要盲目信任 Host header；token 交换的 `redirect_uri` 始终来自同一解析结果。
- callback 失败只暴露 `oidc_failed` 安全错误码。
- 前端 provider DTO 只含 `id` / `label` / `href`，不含 client secret。
- userpass 没有内置注册 / 限流；生产需在边缘另加登录限流。
- Passkey 注册要求已有 session；登录端点公开但必须同源。凭据公钥只从 env 读取，不写日志、不回显，`counter` 固定 0。

## 测试

```bash
pnpm --filter @acrux/auth test:run
pnpm --filter @acrux/auth type-check
```

Vitest 只跑 Node 纯逻辑，不需要 Workers pool；OIDC 测试通过注入 `Configuration` 避免外网。安全回归覆盖：cookie 用途改名重放、tx 服务端过期、未知 provider 不清理 tx、publicOrigin 下的 token `redirect_uri`、Origin/Content-Type、GitHub verified email 选择；Passkey 覆盖挑战前缀 / mode / 过期、503 与 404 语义、canonical base64url / COSE 配置校验，以及能力位为 false 时仍支持安全密钥。
