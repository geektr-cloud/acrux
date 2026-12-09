# @geektr.cloud/acrux-auth

面向需要认证协议与浏览器集成的应用：userpass、signed session、OIDC / OAuth provider 路由、Passkey（WebAuthn）、OpenPGP、浏览器 transport/helper 与跨 module 共享类型。Vue 认证 UI 由 registry 的 `@acrux/auth` 单独分发，不属于此 npm 包。

source-only 包：`exports` 直接指向 `src/`，没有 `dist` 或构建步骤。本包不包含 Vue SFC，也不依赖 `@geektr.cloud/acrux-ui`；`@geektr.cloud/acrux-auth/server` 不导入 Vue 组件，服务端入口不会进入 UI 模块图。

## 安装与 import 边界

只使用认证协议、浏览器 transport/helper 或共享类型时，安装 npm 包：

```bash
# npm 消费端：
pnpm add @geektr.cloud/acrux-auth

# 本仓库 workspace 内：
pnpm --filter <app> add @geektr.cloud/acrux-auth@workspace:*
```

需要认证 UI 的外部应用在配置 `@acrux` registry 后安装本地源码：

```bash
pnpx shadcn-vue add @acrux/auth
```

浏览器根入口只导出 Passkey / PubKey 客户端 transport、proof message 纯函数、`sanitizeNext` 与公开类型，不会拖入 Hono / openid-client / Node runtime：

```ts
import {
  PubKeyPasskeyRequestError,
  authenticatePasskey,
  buildPubKeyCredentialProofMessage,
  buildPubKeyProofMessage,
  getPasskeyStatus,
  getPubKeyPasskeyKeys,
  refreshPubKeyPasskeyKeys,
  registerPasskey,
  registerPubKeyPasskey,
  sanitizeNext,
  supportsPasskeys,
  type PasskeyRegistrationMetadata,
  type PubKeyPasskeyKeysResult,
} from "@geektr.cloud/acrux-auth";
import type { ResolvedPubKey } from "@geektr.cloud/acrux-auth/pubkey-types";
```

跨 module 共享类型使用 `@geektr.cloud/acrux-auth/pubkey-types` 窄子路径。registry UI 不从 npm 根 barrel 引入这些类型，也不复制 DTO。

外部应用从 registry 写入的本地 barrel 导入组件与 UI 私有类型：

```ts
import {
  AuthLogin,
  PubKeyClient,
  type AuthLoginProvider,
  type PubKeyClientSubmitPayload,
} from "@/components/acrux-ui/auth";
```

本仓库内部 workspace 从 `@geektr.cloud/acrux-ui/auth` 编译同一份 UI 源码；共享类型仍从 `@geektr.cloud/acrux-auth/pubkey-types` 导入。

服务端入口提供 Hono、session、userpass、OIDC / OAuth、Passkey 与 OpenPGP 工具：

```ts
import {
  createAuthSession,
  createOidcRoutes,
  createPasskeyCredentialStore,
  createPasskeyRoutes,
  createPubKeyPasskeyRoutes,
  createPubKeyResolver,
  createRequireAuth,
  createUserPassRoutes,
  cloudflare,
  customOidc,
  defineAuthProviders,
  github,
  google,
  verifyDetachedSignature,
} from "@geektr.cloud/acrux-auth/server";
```

不要从根入口导入服务端 API；`./server` 也不应被 SPA 代码引用。`sanitizeNext` 在根入口和 `./server` 同时导出，SPA 不需要复制一份。OpenPGP 只在 `./server` 值导入，SPA 根入口不含 `openpgp`。

## 认证 UI

`@acrux/auth` 分发 `AuthLogin`、内部 `AuthError`、`PubKeyClient`、UI 私有 props / emits / slots 类型与 shell 命令 helper。`AuthLogin` 只处理表单和 provider 链接；`PubKeyClient` 只展示待签名内容与本地命令、收集签名并发出事件，不执行命令、不发起网络请求、不验签。registry 不携带认证后端实现；宿主仍需配置服务端路由、session、凭据和授权策略。

### `AuthLogin`

以下示例使用外部应用的 registry 本地副本；内部 workspace 改从 `@geektr.cloud/acrux-ui/auth` 导入：

```vue
<script setup lang="ts">
import { ref } from "vue";
import { AuthLogin, type AuthLoginProvider } from "@/components/acrux-ui/auth";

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

#### Props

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

`submit` 事件参数是 `{ username, password }`。provider 使用 `Button as-child` 包裹 `href` 链接做原生站内跳转，不依赖 router 或 app store。

#### Slots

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

默认样式复用 Acrux UI 的 Card、Input、Button 与 Notice，使用语义 token、方角与紧凑密度。根元素支持 `class` 透传。

错误容器始终挂载为 `role="alert"`，无错误时为空且不占 margin；初始 `error`（例如 OIDC callback 返回）或 `error` 从空变为非空时，组件会在 `nextTick` 后聚焦该容器，方便读屏与键盘用户感知。默认 Notice 不再创建第二个 live region，错误文案按纯文本渲染；自定义 `error` slot 仍位于同一错误容器内。

### Tailwind source 扫描

外部应用需要让 Tailwind 扫描 registry 写入的认证组件、其它 Acrux UI 组件与 shadcn 基础原语。以下路径假设 CSS 文件为 `src/assets/main.css`，registry 保留标准组件布局：

```css
@source "../components/acrux-ui";
@source "../components/ui";
```

CSS 位于其它目录时按实际相对位置调整 `@source`。本仓库内部 workspace 扫描 `packages/acrux-ui/src`；npm 的 `@geektr.cloud/acrux-auth` 不含 Vue SFC，不需要为其配置 UI 源码扫描。registry 不携带全局 CSS，本包不改 app CSS。

### `PubKeyClient`

通用的 OpenPGP detached 签名引导组件：用「准备签名 → 在本地签名 → 提交签名」三阶段展示待签名原文、可选公钥、armored 公钥与本地 gpg 命令，收集签名后发出 `submit`。组件不执行命令、不发起网络请求、不做验签，也不导入 `openpgp`；验签只能在服务端完成。registry 只提供 UI 与 UI 辅助源码，不携带后端实现，示例中的验证端点由宿主提供。

```vue
<script setup lang="ts">
import { ref } from "vue";
import type { ResolvedPubKey } from "@geektr.cloud/acrux-auth/pubkey-types";
import { PubKeyClient, type PubKeyClientSubmitPayload } from "@/components/acrux-ui/auth";

const message = ref("待签名内容");
const keys = ref<ResolvedPubKey[]>([]);
const fingerprint = ref("");
const loading = ref(false);

const submit = async ({ fingerprint, signature }: PubKeyClientSubmitPayload) => {
  loading.value = true;
  try {
    await fetch("/api/example/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fingerprint, message: message.value, signature }),
    });
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <PubKeyClient
    v-model:fingerprint="fingerprint"
    :message="message"
    :public-keys="keys"
    :loading="loading"
    submit-label="验证签名"
    @select="(key) => (key ? key.suggested_usernames : [])"
    @submit="submit"
  >
    <template #default>用户名、Passkey 或其它附加内容</template>
    <template #button="{ loading }">{{ loading ? "提交中…" : "提交签名" }}</template>
  </PubKeyClient>
</template>
```

#### Props

| prop                  | 默认值       | 说明                                                  |
| --------------------- | ------------ | ----------------------------------------------------- |
| `message`             | 必填         | 被签名原文；按字节原样使用，不 trim、不补换行         |
| `publicKeys`          | 必填         | `ResolvedPubKey[]`，调用方保证 fingerprint 完整且唯一 |
| `v-model:fingerprint` | `""`         | 当前 primary fingerprint；空值自动落到第一个公钥      |
| `contentSummary`      | `""`         | 准备阶段折叠时追加的摘要，例如用户名与 Passkey 状态   |
| `loading`             | `false`      | 提交中；与 `disabled` 一起禁用表单                    |
| `disabled`            | `false`      | 禁用交互（例如尚未生成待签名内容）                    |
| `name`                | `"pubkey"`   | 表单 name / id 前缀                                   |
| `submitLabel`         | `"验证签名"` | 提交按钮文案                                          |
| `loadingLabel`        | `"验证中…"`  | `loading` 时的按钮文案                                |
| `variant`             | `"modal"`    | `"page"` 整页拦截；`"modal"` 大模态内布局             |
| `vulgar`              | `false`      | 使用 `Normal Shell` / `Fucking PowerShell` tab 文案   |

#### Emits

| 事件                 | 参数                            | 说明                                   |
| -------------------- | ------------------------------- | -------------------------------------- |
| `update:fingerprint` | `(fingerprint: string)`         | 选择变化；用于 `v-model:fingerprint`   |
| `select`             | `(key: ResolvedPubKey \| null)` | 当前所选公钥；初始挂载与变化时都会触发 |
| `submit`             | `{ fingerprint, signature }`    | 只有消息、公钥、签名都非空时才触发     |

#### Slots

组件内部结构都带 `data-slot`；插槽只覆盖内容，原生 `<form>` 与 submit button 语义保留。

选择器 option 与折叠时的步骤摘要使用 Long Key ID（完整 primary fingerprint 按 RFC 9580 取 v4 的后 16 位、v6 的前 16 位 hex，大写、每 4 位一组），默认 `key` 插槽在准备阶段展示完整规范化的 Primary fingerprint（40/64 位大写无空格）并附复制按钮，方便直接复制到 gpg；Armored public key 放进 Acrux UI 的 `Disclosure`，默认折叠，需要完整 armor 时展开，`#key` 插槽仍可整体替换这块内容。公钥、自定义用户名 / Passkey 字段与 key 详情位于同一表单区域，不再拆成独立卡片。`suggested_usernames` 不在默认 UI 中展示，调用方可通过 `select` 事件或 `#default` / `#key` 插槽自行使用。

Long Key ID 只用于选择器与摘要的展示；完整 fingerprint 详情与复制值、`v-model:fingerprint`、`select` / `submit` 事件、签名命令与服务端验签仍使用完整 primary fingerprint。只有一把公钥时选择器禁用（保持当前选中项与 label 布局，hidden fingerprint 输入不受影响），多把时可正常切换。

| slot         | 作用域                                                   | fallback                                                      |
| ------------ | -------------------------------------------------------- | ------------------------------------------------------------- |
| `guide`      | `{ command: string \| null }`                            | 两种 variant 都说明 gpg 本地签名的用途                        |
| `page-aside` | —                                                        | 两种 variant 都在三阶段后追加全宽内容；名称为兼容保留         |
| `key`        | `{ publicKey, fingerprint }`                             | 准备阶段的完整 fingerprint 与复制按钮、默认折叠的 armored key |
| `default`    | `{ publicKey, fingerprint, command, disabled, loading }` | 准备阶段的 username / Passkey 等附加字段                      |
| `command`    | `{ command }`                                            | `CodeBlock` 只读纯文本与复制动作                              |
| `button`     | `{ disabled, loading }`                                  | 按钮文案；原生 submit button 不会被替换                       |
| `actions`    | `{ disabled, loading }`                                  | 整个动作区；完全替换按钮时才用                                |
| `error`      | `{ message }`                                            | 组件自身的校验错误；默认 Notice 位于可聚焦 alert 容器         |

#### 三阶段与状态推进

同一时刻只展开一个阶段。阶段标题是带编号的真实 `h2`，标题内原生 button 提供 `aria-expanded` / `aria-controls`，当前标题用 `aria-current="step"` 标识；非活动 panel 不挂载，不进入 Tab 顺序。折叠按钮不增加方向键或 roving tabindex；chevron 靠近标题，只在允许动效时旋转。自动推进、继续和返回后聚焦新阶段标题。

- `message` 为空时从「准备签名」开始；已有消息的静态用法直接从「在本地签名」开始。后续生成 / 清空消息也会自动进入本地签名 / 准备阶段，不依赖重挂组件。
- 准备阶段折叠时显示 Long Key ID，完整 fingerprint 在展开后的公钥详情中可复制；摘要追加 `contentSummary`，真实 Passkey 流程可由调用方传入用户名与 Passkey 状态。已解锁阶段可通过标题返回查看，单纯切换面板不会清空签名。
- 本地签名阶段中，待签名内容与签名命令是等权主工作区，宽屏两列、窄屏单列；命令可用时「继续提交签名」才进入第三阶段。
- key 或 message 变化会清空已填签名、重置已解锁进度并回到本地签名（消息为空则回准备），避免旧签名误提交。提交阶段的格式提示、校验错误与原生 submit button 位于同一主区域。

#### 布局形态

`variant` 只改变外层布局，插槽与提交行为完全一致：

- `variant="page"`：`min-h-svh` 页面居中，内容区 `max-w-5xl`，主体不渲染 Card 外框或阴影，适合独立 URL 的整页拦截和较长的签名表单。消息展示区更高，动作区随文档流排列。
- `variant="modal"`（默认）：`w-full` 填满调用方容器，保留 Card 外壳，最高约 `85vh`，body 内部滚动，提交动作随内容滚动。组件不自带 modal primitive，遮罩、焦点陷阱和关闭行为由调用方负责。

两种形态提供同一组 slots；未覆盖 `guide` 时都有同一条默认说明，`page-aside` 也都会在三阶段之后渲染。两者都使用语义 token、方角和紧凑密度。

#### 命令 tab 与 shell 选择

签名命令区提供 `Unix-like Shell` / `PowerShell` 两个 tab。`vulgar` 为 `true` 时文案变为 `Normal Shell` / `Fucking PowerShell`。tab 是 `role="tablist"` 下的原生 `button type="button"`，带 `role="tab"`、`aria-selected`、roving `tabindex` 与对应的 `role="tabpanel"`；`ArrowLeft` / `ArrowRight` / `Home` / `End` 移动并同步选中（selection follows focus）。选中态用下划线加字重，不只靠颜色区分，两个 tab 等宽等高。

默认 tab 由 registry 安装到宿主的 UI 本地 shell helper 根据 `navigator.userAgent` 决定：Windows → `powershell`，其他 → `unix`；SSR / Node 没有 `navigator` 时安全回退 `unix`。组件挂载后应用该默认值，首屏服务端渲染始终是 `unix`，避免 hydration 不一致。

签名命令由同一 UI 源码中的本地纯函数生成，不属于 npm 包公共 API。

Unix-like Shell 的常规消息命令：

```
echo -n '<message>' | gpg --local-user '<fingerprint>' --detach-sign --armor
```

`message` 以 `-` 开头或包含反斜杠时，自动改用 `printf '%s'` 保字节：

```
printf '%s' '<message>' | gpg --local-user '<fingerprint>' --detach-sign --armor
```

- `echo -n` 在不同 shell / 实现下可能把以 `-` 开头的参数当作选项、或解释反斜杠；这两种消息改用 `printf '%s'`，不假设所有情况都能用 `echo`。
- 单引号按 POSIX shell 规则转义（`'` → `'\''`），消息里的换行、引号与元字符不会被解释。
- fingerprint 不追加 `!`，让 gpg 按默认规则为该 primary key 选择 signing subkey。

PowerShell 使用临时文件生成命令：

```
$m='<message>'; $f=[IO.Path]::GetTempFileName(); [IO.File]::WriteAllText($f,$m,[Text.UTF8Encoding]::new($false)); gpg --local-user '<fingerprint>' --detach-sign --armor --output - $f; Remove-Item $f
```

- 不使用 `echo ... | gpg`：PowerShell 管道会补 CRLF，Windows PowerShell 5 的管道还可能加 UTF-8 BOM，gpg 会把 BOM / CRLF 一起签进去，与服务端按原始字节验签不一致。临时文件方案用 `[Text.UTF8Encoding]::new($false)` 明确写入无 BOM UTF-8，签完立即删除。
- 单引号字符串不做变量展开或反引号转义，只需把 `'` 写成 `''`；`$`、反引号、换行都按原样保留。
- message 不 trim、不补换行；fingerprint 规范化后同样按单引号规则转义。
- `message` 为空时不生成命令，提交按钮禁用；不会产出空消息命令这种容易误判的提示。

组件本身不调用这些命令。请在受信任的本地终端手动运行，把 stdout 的 `-----BEGIN PGP SIGNATURE-----` 文本粘贴回签名框。

## 服务端 session

```ts
import { createAuthSession } from "@geektr.cloud/acrux-auth/server";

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
- cookie 值内部带 `s2.` 版本/用途前缀；没有该前缀的 signed value 一律拒绝。旧版本 session 会失效，需要重新登录。
- OIDC transaction 使用独立的 `tx1.` 前缀。Hono signed cookie 只签 value、不绑 cookie 名，因此两个方向都必须做用途隔离，防止把匿名 tx 改名成 session 绕过登录。

`createRequireAuth(session, { allowRead: true })` 可用于 app 自己的权限层：`GET` / `HEAD` 未登录放行，写请求返回 401；通过后 identity 在 `c.get("authIdentity")`。`session.get` 本身也公开，便于 app 实现更细规则。

## userpass

```ts
import { createUserPassRoutes } from "@geektr.cloud/acrux-auth/server";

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

单凭据、纯流程验证的 WebAuthn 支持：注册要求已有 session，登录成功默认写 `passkey:<username>` session，也可用 `sessionIdentity` 指定 opaque identity（例如 `passkey:admin-capability`）。不做凭据管理 CRUD、多用户绑定、conditional UI 或自动登录。

### 服务端

```ts
import { createPasskeyCredentialStore, createPasskeyRoutes } from "@geektr.cloud/acrux-auth/server";

// 静态 PASSKEY_* 作为 seed；PGP 授权路由可在运行时向同一个 store 加入更多凭据。
const store = createPasskeyCredentialStore(
  env.PASSKEY_CREDENTIAL_ID && env.PASSKEY_PUBLIC_KEY
    ? { id: env.PASSKEY_CREDENTIAL_ID, publicKey: env.PASSKEY_PUBLIC_KEY }
    : undefined,
);

app.route(
  "/api/auth/passkey",
  createPasskeyRoutes({
    rpName: "Acrux",
    username: env.INITIAL_USER,
    session,
    secret: env.INITIAL_PASSWORD,
    publicOrigin: env.PUBLIC_ORIGIN,
    store,
    // 可选；默认 `passkey:<username>`。宿主可用固定 capability identity 代替用户名。
    sessionIdentity: "passkey:admin-capability",
    // 仅当部署了 PGP 信任起点时才开启匿名 attestation；见「OpenPGP 授权 Passkey 注册」。
    allowAnonymousRegistration: Boolean(env.INITIAL_PUBLIC_KEY),
  }),
);
```

| 方法   | 路径                | 说明                                                           |
| ------ | ------------------- | -------------------------------------------------------------- |
| `GET`  | `/status`           | `{ enabled: boolean }`；不返回 credential id / public key      |
| `POST` | `/register/options` | 必须已登录且同源；生成注册选项，写注册挑战                     |
| `POST` | `/register/verify`  | 校验注册响应，返回 `{ id, public_key, metadata }`              |
| `POST` | `/login/options`    | 无 session 要求，但校验同源；未配置凭据返回 503                |
| `POST` | `/login/verify`     | 校验断言；凭据 id 不匹配返回 404，其他失败 401，成功写 session |

`metadata` 是 client-safe 的 `PasskeyRegistrationMetadata`：`aaguid`、`fmt`（实际 `registrationInfo.fmt`）、`counter`、可选 `transports`、`backup_eligible`、`backed_up` 与 `device_type`（`"singleDevice" | "multiDevice"`）。`backup_eligible` 由 `credentialDeviceType === "multiDevice"` 得出，`backed_up` 取 `credentialBackedUp`，`device_type` 保留原值；`transports` 未提供时保持缺省，不转换为空数组。只返回这些规范字段，不返回 `attestationObject`、`clientDataJSON`、extensions 或 origin。为兼容旧服务端，`PasskeyRegistrationResult.metadata` 类型为可选；当前路由成功时始终返回。

- `credential` / `store` 都缺省时注册仍可用，`GET /status` 为 `false`，登录端点返回 503。404 只保留给认证断言的 `credential.id` 不匹配。静态配置只有一把凭据；运行时 `store.add` 可追加动态凭据（见下节）。
- 注册 `user.name` / `user.displayName` 非空；`attestationType: "none"`，`userVerification: "required"`，`residentKey: "discouraged"`（非 discoverable），已配置凭据会进入 `excludeCredentials`。
- `expectedOrigin` 是 `publicOrigin`（未配置则为请求 origin）的完整 origin；RP ID 是它的 hostname，不含端口。生产配置 `publicOrigin`；本地经 Vite 代理时把 `publicOrigin` 设为浏览器地址 `http://localhost:5173`，否则会按内部请求 origin 校验而失败。
- 挑战放在签名 `HttpOnly; Secure; SameSite=Lax; Path=/` cookie，默认名 `__Host-acrux_passkey`，值带 `pk1.` 用途前缀，绑定 mode、identity（仅注册）、origin、rpID 与 `iat`，5 分钟有效，读取后立即删除。`pk1.` 与 session `s2.`、OIDC `tx1.` 不能互换。
- 启动时校验 `credential.id` 是非空、canonical、未填充 base64url 且长度模 4 不为 1；`publicKey` 还必须能由 `@simplewebauthn/server` helper 解码为合法 COSE 公钥，否则立即抛错。
- `/register/verify` 与 `/login/verify` 只接受 `application/json`（允许 charset），其他 Content-Type 返回 415；两个 options 端点没有请求体，不要求 Content-Type。
- 注册挑战绑定发起时的 opaque session identity；换 session 后校验失败。
- 登录不信任客户端的 `publicKey` / `counter` / `transports` / `userHandle`，只用 env 中的公钥与固定 `counter: 0`。
- 所有 POST 带 `Origin` 时必须同源；没有 `Origin` 的 curl 等客户端放行，与 userpass 一致。

### 前端

```ts
import { authenticatePasskey, getPasskeyStatus, registerPasskey, supportsPasskeys } from "@geektr.cloud/acrux-auth";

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
3. 重新部署后 `status` 为 `true`；清除 session，调用 `authenticatePasskey()`，应写入配置的 `sessionIdentity`（默认 `passkey:<username>`）session。
4. 轮换凭据时先移除 env 中的旧值，重新注册后再写入新值。

本地必须用 `http://localhost:<port>`；`127.0.0.1` 不是可用的 WebAuthn RP ID（浏览器会抛 `SecurityError`），即使它属于 secure context。生产必须 HTTPS。

### 限制

- 静态配置只有一把凭据；PGP 授权可在同一 store 追加 per-isolate 动态凭据（见下节）。仍不提供注册管理、删除、重命名、多用户或多设备列表。
- `counter` 固定 0，明确不做克隆检测；不要把它当成高安全级别的唯一认证。
- 没有 KV 或其他服务端挑战存储：挑战靠签名 cookie + 读取即删实现浏览器侧单次使用，5 分钟内重放抓到的 cookie 不在防护范围内；登录断言本身仍绑定 challenge。
- 注册成功后不会自动更新 env，也不会自动让后续请求生效；需要重新配置部署。

## OpenPGP 授权 Passkey 注册

在静态 `PASSKEY_*` 之外，用 OpenPGP detached 签名授权新的 Passkey 凭据。用户先匿名创建 Passkey，再用 PGP 私钥签署一条包含 credential 的消息。默认 `store` 模式在验签通过后把凭据加入同一个 per-isolate store；`completeRegistration` 模式把最终登记交给宿主，可接 D1 等外部持久化。两种模式都不写 session，包本身也不保存 username 或账户关系。

OpenPGP 只在 `@geektr.cloud/acrux-auth/server` 值导入。SPA 的 `PubKeyClient` 来自 registry 本地 `@/components/acrux-ui/auth`，client-safe proof message helper 与 transport 来自包根；`ResolvedPubKey` 等跨 module 共享纯类型从 `@geektr.cloud/acrux-auth/pubkey-types` 导入。这些浏览器入口都不会打包 `openpgp`。

### 公钥解析

```ts
import { createPubKeyResolver, resolvePubKey, verifyDetachedSignature } from "@geektr.cloud/acrux-auth/server";

// 一次性解析：返回每把 key 一条记录。
const keys = await resolvePubKey("github:geektr");

// per-isolate 缓存：默认构造即发起一次解析；Workers 禁止 global fetch 时用 autoStart: false。
const resolver = createPubKeyResolver(env.INITIAL_PUBLIC_KEY, {
  autoStart: false, // 在首个请求上下文调用 ensureStarted()
  // fetch?: typeof fetch; // 测试注入
  // timeoutMs?: number;   // 默认 5000
  // maxBytes?: number;    // 默认 1 MiB
});

resolver.status; // "loading" | "ready" | "error"
resolver.error; // 最近一次失败；成功后清空
resolver.list(); // ResolvedPubKey[] 快照
resolver.get("ABCD..."); // 按 primary fingerprint 精确查找
resolver.ensureStarted(); // 首次调用触发一次后台解析；之后幂等
await resolver.refresh(); // 手动重试；并发调用共享同一个 Promise（singleflight）
```

支持的 `source`：

| source                               | 行为                                                                                                              |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| inline armored                       | 一段或多段 `-----BEGIN PGP PUBLIC KEY BLOCK-----`；不联网                                                         |
| `github:user` / `gitlab:user`        | 拉取 `https://github.com/<user>.gpg` / `https://gitlab.com/<user>.gpg`；只接受账号名，`.keys` / `.pgp` 后缀会拒绝 |
| `https://...`                        | 直接下载 armored 或 binary；只允许 HTTPS，禁止 URL 内嵌凭据                                                       |
| 裸 email（含 `@`）                   | WKD：先 advanced，DNS / 404 / 410 失败才回退 direct；超时与 5xx 不回退                                            |
| `ubuntu:<long key id\|fingerprint>`  | `keyserver.ubuntu.com`；KeyID 只接受 16 位 hex，完整 fingerprint 支持 40 / 64 位                                  |
| `openpgp:<long key id\|fingerprint>` | `keys.openpgp.org`；16 位 KeyID 用 by-keyid，40/64 位完整 fingerprint 用 by-fingerprint                           |
| 其它（`http://`、未知 scheme、空值） | `PubKeyError("invalid-source")`                                                                                   |

- keyserver 的 KeyID 只接受 16 位 hex long ID（可带 `0x` 前缀）；8 位 short ID 会被拒绝。完整 fingerprint 支持 40 / 64 位，可匹配 primary key 或其 signing subkey。
- fingerprint 统一规范化为无空格大写 hex；`ResolvedPubKey.fingerprint` 始终是 primary fingerprint，不会输出 subkey fingerprint。
- 结果按 primary fingerprint 去重；`ResolvedPubKey` 为 `{ fingerprint, armoredKey, suggested_usernames }`。
- `suggested_usernames` 汇总所有 UID 的 email local-part、name 与来源账号（`github:` / `gitlab:`），按小写去重。
- 远程请求 5 秒超时、1 MiB 上限、只允许 HTTPS；错误统一为 `PubKeyError`，`code` 为 `invalid-source` / `invalid-input` / `fetch-failed` / `http-error` / `timeout` / `too-large` / `parse-failed` / `no-key` / `fingerprint-mismatch`。
- 缓存只在当前 isolate：重启、部署更新或 isolate 漂移后重新解析。`refresh` 成功时原子替换；失败保留上一次成功缓存。

### 验签

```ts
const valid = await verifyDetachedSignature({
  keys: resolver.list(),
  fingerprint: "ABCD...",
  message,
  signature, // armored detached signature
});
```

- 只接受 binary detached 签名（`gpg --detach-sign --armor` 的默认输出）；textmode 签名会被拒绝。
- 只使用 primary fingerprint 完全匹配的那把 key，不遍历解析结果里的其它密钥；允许该 key 自己的 signing subkey。
- armor 里可能有多个签名 packet：只要所选 primary key 或其 signing subkey 至少有一个有效签名就返回 `true`，其它 key 的签名 packet 不会拖垮整体结果。
- 签名不匹配、消息被改、key / subkey 当前过期或撤销、签名过期都返回 `false`；fingerprint 或 signature 格式非法抛 `PubKeyError("invalid-input")`。
- 验签用 OpenPGP.js，并额外检查当前时刻 key 仍有效，拒绝“签名之后才过期 / 撤销”的 key；60 秒容忍只用于签名创建时间，不放松当前 revoked / expiry 判断。
- string message 有意提供两种 byte-level 候选：先验原始 UTF-8 bytes，失败后验 `EF BB BF + 原始 UTF-8 bytes + 0D 0A`，兼容 Windows PowerShell 管道。任一候选通过相同的签名与 key 状态检查即返回 `true`，两者都失败才返回 `false`。
- 不做 trim、通用换行归一化或独立 BOM 去除；`message + LF`、`message + CRLF`、`BOM + message` 不会因此额外放行。`Uint8Array` 输入始终只按调用方提供的原始 bytes 验签，不增加候选。

### 路由

```ts
import {
  createPasskeyCredentialStore,
  createPubKeyPasskeyRoutes,
  createPubKeyResolver,
} from "@geektr.cloud/acrux-auth/server";

const resolver = createPubKeyResolver(env.INITIAL_PUBLIC_KEY);
const store = createPasskeyCredentialStore(staticCredential);

app.route(
  "/api/auth/pubkey",
  createPubKeyPasskeyRoutes({
    resolver,
    store, // 与 createPasskeyRoutes 共用，注册后立即对登录生效
    publicOrigin: env.PUBLIC_ORIGIN,
    // 可选；默认 "username" legacy 格式，显式改用 credential-only 格式。
    proofMode: "credential-only",
  }),
);
```

需要宿主持久化或额外登记门禁时，用 `completeRegistration` 替换 `store`：

```ts
createPubKeyPasskeyRoutes({
  resolver,
  publicOrigin: env.PUBLIC_ORIGIN,
  completeRegistration: async ({ credential, metadata, proof }) => {
    // legacy proof 可用解析后的 username 做宿主门禁；不要重新解析原始 message。
    if (!("username" in proof) || proof.username !== "root") return "forbidden";

    const persisted = await credentials.persist(credential);
    if (persisted === "conflict") return "conflict";
    if (metadata) await credentialMetadata.persist(credential.id, metadata);
    return "registered";
  },
});
```

`store` 与 `completeRegistration` 在类型上互斥；同时提供或都未提供也会在启动时抛错。回调只在 Origin、JSON、请求体、metadata、proof、PGP 验签及 canonical base64url / COSE 公钥校验全部通过后执行，并在成功响应前被 `await`。输入只包含转换后的 `credential: { id, publicKey }`、可选 `metadata` 和当前 `proofMode` 对应的 parsed proof；宿主不需要克隆请求或再次解析 body / proof。

回调返回 `"registered"` / `"conflict"` / `"forbidden"`，分别映射为 200 / 409 / 403；throw 或 reject 统一映射为通用 500。回调返回状态而不是 `Response`，持久化与异常语义由宿主掌握。默认 `store` 分支不变：同 id 同 key 幂等，同 id 异 key 为 409，其他 `store.add` 异常仍为 400。

| 方法   | 路径        | 鉴权              | 说明                                                                        |
| ------ | ----------- | ----------------- | --------------------------------------------------------------------------- |
| `GET`  | `/keys`     | 公开              | `{ status, keys }`，始终 200；`status` 为 resolver 状态                     |
| `POST` | `/refresh`  | 公开，但必须同源  | 重新解析并返回 `{ status, keys }`；来源不符 403，解析失败 502（旧缓存保留） |
| `POST` | `/register` | 公开，同源 + JSON | 验签后加入 store 或等待 completion，成功 `{ registered: true, id }`         |

未配置信任起点时，app 可以挂载一个统一返回 JSON 404 的 disabled 子应用。不要只依赖“路由未匹配 → 404”：SPA 兜底路由可能把未匹配的 `GET` 变成 HTML 200，前端无法区分“未配置”和加载失败。

`POST /register` 请求体：

```json
{
  "fingerprint": "<primary fingerprint>",
  "message": "<uuidv7>:<username>:<credential.id>:<credential.public_key>",
  "signature": "<armored detached signature>",
  "credential": { "id": "<credential id>", "public_key": "<base64url COSE>" }
}
```

`proofMode: "credential-only"` 时 `message` 改为 `<uuidv7>:<credential.id>:<credential.public_key>`，不包含 username。默认 `"username"` 保持上面的 legacy 格式，两种格式不会互相接受。

顶层可附加 `metadata?: PasskeyRegistrationMetadata`。服务端 strict 校验其 128-bit AAGUID 外形（含全零及非 RFC UUID version / variant 值）、非空限长 `fmt`、uint32 `counter`、有限数量与长度的 `transports`，并要求 `backup_eligible` 与 `device_type` 一致、`backed_up` 只在可备份时允许为 `true`。`credential` 仍严格只有 `{ id, public_key }`；`metadata` 不进入 proof message、验签或 `store.add`。store 分支忽略它，completion 分支把同一份已校验数据传给宿主。

状态码：`400` 请求体 / 消息格式 / 凭据编码无效，`401` 签名或消息后缀不匹配，`403` 来源不符或 completion 拒绝，`409` store 检测到同 id 不同 public key 或 completion 返回冲突，`410` 消息过期，`413` 请求体过大，`415` 非 JSON，`500` 内部错误或 completion 异常，`502` refresh 失败，`503` 公钥尚未就绪。

### 客户端传输

包根的 client-safe 传输模块集中封装固定路径、fetch 参数、JSON 解析与响应 runtime 校验，不返回 `Response`：

```ts
import {
  buildPubKeyCredentialProofMessage,
  getPubKeyPasskeyKeys,
  refreshPubKeyPasskeyKeys,
  registerPasskey,
  registerPubKeyPasskey,
} from "@geektr.cloud/acrux-auth";

const snapshot = await getPubKeyPasskeyKeys();
const refreshed = await refreshPubKeyPasskeyKeys();

// 保持现有顺序：app 生成 UUIDv7 → 共享 builder → registry 的 PubKeyClient 收集本地签名 → register。
// 与上面路由示例的 proofMode: "credential-only" 对应；legacy 模式改用 buildPubKeyProofMessage。
const registration = await registerPasskey();
const credential = { id: registration.id, public_key: registration.public_key };
const message = buildPubKeyCredentialProofMessage(uuidv7(), credential);
const result = await registerPubKeyPasskey({
  fingerprint,
  message,
  signature,
  credential,
  // 可选：metadata 必须放在顶层，不能塞进严格校验的 credential。
  ...(registration.metadata ? { metadata: registration.metadata } : {}),
});
```

- 默认 `basePath` 为 `/api/auth/pubkey`，三个函数都可传 `{ basePath }`；POST 使用 `credentials: "same-origin"`，register 发送 JSON。
- keys / refresh 返回规范化的 `{ status?, keys }`。服务端当前契约仍是 `{ status, keys }`；为保持 demo 已有兼容性，也接受顶层 `ResolvedPubKey[]`，此时没有 `status`。数组中的 malformed key 条目会被过滤，malformed 顶层数据或未知 `status` 会被拒绝。
- register 的成功响应必须同时满足 `registered === true` 与非空字符串 `id`，否则按无效响应处理，不在客户端伪造成功或回退 id。
- 非 2xx 与 2xx 的 malformed JSON / 数据统一抛 `PubKeyPasskeyRequestError`，通过只读 `status` 保留 HTTP 状态；网络失败原样抛出，不伪装成 HTTP 错误。调用方据此区分 404 disabled、503 not ready、403 origin、502 refresh 失败、409 conflict 与 410 expired。
- 传输层不含 UI 文案，不操作 Pinia / auth store，也不调用 `auth.loadPasskeyStatus()`。视图状态、中文文案、失败时旧缓存保留、成功后的 `registeredId` 与 Passkey 状态刷新都由 app 负责。完整动态 PGP 授权流程仍只由 kitchen-sink `/auth` 页面组合，不进入 acme-hub。registry 的 `@acrux/auth` 只提供可编辑 UI，不携带这些后端路由或自动注册逻辑。

### 消息、时效与重放

前后端共享 client-safe 的 proof message 纯模块。app 仍负责选择 UUIDv7 实现并生成 UUID，再调用共享 builder；不在组件或路由里复制消息模板与限额：

```ts
import {
  buildPubKeyCredentialProofMessage,
  buildPubKeyProofMessage,
  PUBKEY_PROOF_USERNAME_MAX_LENGTH,
} from "@geektr.cloud/acrux-auth";

const usernameMaxLength = PUBKEY_PROOF_USERNAME_MAX_LENGTH;
const uuid = uuidv7(); // 由 app 现有的 UUIDv7 实现生成。
const message = buildPubKeyProofMessage(uuid, username, credential);

// credential-only 模式使用另一对 builder / parser，不接收 username。
const credentialOnlyMessage = buildPubKeyCredentialProofMessage(uuid, credential);
```

`parsePubKeyProofMessage(message, credential)` 是 legacy 格式的解析入口；`parsePubKeyCredentialProofMessage(message, credential)` 对应 credential-only 格式。两者都默认用 `Date.now()` 判断时间窗；路由只把 `PubKeyProofError.code` 映射为 HTTP 响应，纯模块不返回 HTTP response，也不验签。builder、parser、`PubKeyProofError`、`PubKeyProofMode`、相关纯类型与 `PUBKEY_PROOF_*` 限额常量均从包根导出。

- legacy 消息格式固定为 `${uuidv7}:${username}:${credential.id}:${credential.public_key}`，用第一个冒号切出 UUID，再用固定的 credential 后缀反推 username；username 本身可以含冒号。credential-only 消息格式固定为 `${uuidv7}:${credential.id}:${credential.public_key}`，UUID 后的内容必须与请求 credential 完全一致；不要用空 username 伪造同一种格式。PowerShell 兼容只增加验签字节候选，UUID、credential 后缀等业务绑定始终解析并校验请求中的原始 message。
- UUIDv7 内嵌的 48 bit 毫秒时间就是 Message Timestamp：允许最多 60 秒未来偏移，最多回溯 5 分钟，超窗返回 410。
- 同一个 60 秒未来偏移也用于容忍 OpenPGP 签名创建时间；当前 key 的 revoked / expiry 状态仍按真实 `now` 判断，不因容忍放宽。
- 消息不允许换行；username 非空且 ≤ 256 字符；请求体 ≤ 64 KiB，message ≤ 8192 字符，signature ≤ 16 KiB。
- **没有服务端 pending 状态**：有效窗口内同一消息可以被重放。默认 store 以 credential id 为幂等键——同 id 同 public key 重复注册返回成功但不新增，同 id 不同 public key 返回 409；completion 分支由宿主实现同等持久化与幂等策略。
- 默认 store 的凭据只存在于当前 isolate 内存，不保存 username，不与 session 或账户绑定；重启 / 部署 / isolate 漂移后失效，需要重新授权。多 isolate 部署下不同实例的凭据集合可能不一致。completion 分支是否持久化、何时对登录生效由宿主决定。

### 与匿名 attestation 配合

动态注册依赖“先拿到 attestation、再证明 PGP 控制权”的顺序：

```ts
// 仅当配置了 INITIAL_PUBLIC_KEY 时开启。
createPasskeyRoutes({ /* ... */ store, allowAnonymousRegistration: true });
```

1. 浏览器调用 `registerPasskey()`：`POST /register/options` → `navigator.credentials.create` → `POST /register/verify`。匿名路径只返回 `{ id, public_key, metadata }`，不写 session、不加入 store。
2. 前端用 UUIDv7 实现生成 UUID，按宿主选择的 proof mode 调用 `buildPubKeyProofMessage`（legacy）或 `buildPubKeyCredentialProofMessage`（credential-only）组出消息，使用 registry 的 `PubKeyClient` 展示 gpg 命令并收集本地签名。
3. 用户在本地生成 detached armor 签名并粘贴。
4. `POST /register` 验签；默认模式成功才把凭据加入 store，completion 模式则等待宿主确认登记。

`attestationType: "none"` 的匿名 attestation 不证明客户端持有 Passkey 私钥，也不构成授权；它只是把 credential id 与 public key 交给后续步骤。唯一授权是 PGP 签名同时绑定该 credential id 与 public key，验签通过后凭据才生效。`allowAnonymousRegistration` 默认 `false`，未配置 PGP 信任起点时不要开启。

### 限制

- `INITIAL_PUBLIC_KEY` 是单一信任起点：谁控制对应私钥，谁就能注册 Passkey；没有多用户、撤销列表或按来源分权。
- `POST /refresh` 匿名可调用且没有内置限流，可被用来反复触发外部解析请求；singleflight 只合并并发。
- 无 pending / 一次性 nonce，签名在 5 分钟窗口内可重放；幂等只覆盖 credential id。
- 默认 store 的动态凭据不持久化，包也不提供列表、删除或轮换接口；轮换只能等 isolate 重启或重新授权。需要这些能力的宿主使用 completion 自行实现。
- 远端公钥来源依赖第三方可用性；解析失败不影响 Worker 启动，但会让 `GET /keys` 的 `status` 为 `error`。

## OIDC / OAuth

```ts
import {
  cloudflare,
  createOidcRoutes,
  customOidc,
  defineAuthProviders,
  github,
  google,
} from "@geektr.cloud/acrux-auth/server";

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
- signed cookie value 做双向用途隔离：session 用 `s2.`，OIDC transaction 用 `tx1.`；改名重放会被拒绝。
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
pnpm --filter @geektr.cloud/acrux-auth test:run
pnpm --filter @geektr.cloud/acrux-auth type-check
```

`acrux-auth` 的 Vitest 只跑 Node 纯逻辑，不需要 Workers pool，也不包含 Vue SFC 或 shell 命令 UI helper 测试；OIDC 测试通过注入 `Configuration` 避免外网。安全回归覆盖：cookie 用途改名重放、tx 服务端过期、未知 provider 不清理 tx、publicOrigin 下的 token `redirect_uri`、Origin/Content-Type、GitHub verified email 选择；Passkey 覆盖挑战前缀 / mode / 过期、503 与 404 语义、canonical base64url / COSE 配置校验，以及能力位为 false 时仍支持安全密钥。

认证 UI、shell 命令 helper 与 Stepper 的测试由 `@geektr.cloud/acrux-ui` 维护：

```bash
pnpm --filter @geektr.cloud/acrux-ui test:run
pnpm --filter @geektr.cloud/acrux-ui type-check
```

这些测试覆盖 `AuthLogin` / `PubKeyClient` 组件行为、POSIX / PowerShell 转义、fingerprint 规范化、userAgent 默认 shell、三阶段流程状态与 SSR accordion 结构。Vue 布局与 tab / accordion 浏览器交互不为组件强行引入测试框架。
