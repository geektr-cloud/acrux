# Acrux

Acrux（南十字座 α 星，Alpha Crucis）是一个 pnpm monorepo，沉淀一套 **Cloudflare Workers 上的全栈类型安全 CRUD 范式**：Vue 3 SPA 与 Hono JSON API 跑在同一个 Worker 里，D1（SQLite）+ Drizzle 负责持久化；集合、服务端路由、认证协议与传输 helper 通过 `@geektr.cloud/acrux-*` 包复用，全部 Vue UI 通过 shadcn-vue registry 以可编辑源码分发。

仓库里同时包含一个验证服务器与后端交互的参考应用、一个托管组件展示、文档与 registry 的 VitePress 站点，以及可复用的抽象包。

## 仓库布局

```
apps/
  kitchen-sink/   参考应用：Vue 3 SPA + Hono API + D1，现有 memo / type /
                  attachment 三类实体。部署为 `memos` Worker
                  （memos.geektr.cloud），同时是真实后端集成的 dogfood 宿主。
  acrux-docs/     VitePress 文档站；同域托管 registry JSON
                  （acrux.geektr.cloud/r/acrux-ui/v0/）。
  acme-hub/       独立 checkout 的 registry 消费者，被 .gitignore 排除，
                  不属于本仓库内容。
packages/
  acrux/          @geektr.cloud/acrux-core           Vue 集合 / 异步 / 校验抽象（元组式 API）
  acrux-server/   @geektr.cloud/acrux-server         CRUD / 分页 / cursor 路由工厂 + HTTP / 校验工具
  acrux-auth/     @geektr.cloud/acrux-auth           userpass / session / OIDC / Passkey / OpenPGP 与客户端 transport
  acrux-ui/       私有 workspace UI 模块              五组应用组件 + 独立 auth 模块 + shadcn 原语；registry 权威源
  eslint-config/  @geektr.cloud/acrux-eslint-config  共享 ESLint flat config + Prettier 配置
```

`@geektr.cloud/acrux-core`、`@geektr.cloud/acrux-server`、`@geektr.cloud/acrux-auth` 是公开 **source-only** 包：`exports` 直接指向 `src/`，没有构建步骤，Vite 与 vue-tsc 直接编译源码。`@geektr.cloud/acrux-auth` 通过 `./server` 入口隔离 Hono / openid-client 依赖，SPA 只能从根入口导入。`packages/acrux-ui` 是私有 workspace 模块，暴露五组、独立 `auth` 子路径与 `./ui/*` 供内部编译；外部 Vue SFC 统一由 shadcn-vue registry 分发。

## 要求

- **pnpm** `11.5.0`（见根 `package.json` 的 `packageManager`）
- **Node** `^22.12.0`、`^24.0.0` 或 `>=26.0.0`

## 快速开始

```sh
pnpm install
```

首次启动前，先把本地 D1 的迁移按顺序应用一次（每个 `apps/kitchen-sink/drizzle/<migration>/migration.sql` 只需执行一次）：

```sh
cd apps/kitchen-sink
pnpm exec wrangler d1 execute main --local --file=drizzle/<migration>/migration.sql
```

本地 Worker 需要认证配置。在 `apps/kitchen-sink/.dev.vars`（已被 git 忽略）中配置，示例见 [`apps/kitchen-sink/.dev.vars.example`](apps/kitchen-sink/.dev.vars.example)：

```sh
INITIAL_USER=root
INITIAL_PASSWORD=dev-password
PUBLIC_ORIGIN=http://localhost:5173
# 可选：PGP 授权 Passkey 的信任起点，例如 github:username；留空关闭
# INITIAL_PUBLIC_KEY=
```

`INITIAL_USER` 缺省为 `root`；`INITIAL_PASSWORD` 必填，缺失时 Worker 拒绝启动（无法签名 cookie）。本地通过 Vite 时必须显式配置 `PUBLIC_ORIGIN=http://localhost:5173`：Worker 看到的请求 origin 可能丢掉 5173 端口（变成 `http://localhost`），导致 OIDC 回调与 Passkey 的 origin / rpID 校验不一致。生产改为 `https://memos.geektr.cloud`。

然后启动开发服务器：

```sh
cd ../..
pnpm dev
```

打开终端输出的 `http://localhost:5173`，用 `INITIAL_USER` + `INITIAL_PASSWORD` 登录（不要改用 `127.0.0.1`）。界面文案为 zh-CN。未登录可以浏览列表与详情，创建、修改、删除需要登录。

`pnpm dev` 通过 `@cloudflare/vite-plugin` 运行真实 Worker 代码和本地 D1，没有独立的 Node 服务端。

## 认证

登录协议由 workspace 包 `@geektr.cloud/acrux-auth` 提供：userpass 路由、Cloudflare Access OIDC 路由、Passkey 路由与 signed session cookie。SPA 从包根入口取 Passkey 客户端 helper，`AuthLogin` / `PubKeyClient` 从私有 workspace 的 `@geektr.cloud/acrux-ui/auth` 导入；外部消费者通过 `@acrux/auth` 获得同一 UI 源码。协议与 cookie 代码只在 Worker 侧。

**凭据与 session**

- 初始账号由 `INITIAL_USER`（默认 `root`）与必需的 `INITIAL_PASSWORD` 决定，没有注册流程，也不落库。
- `INITIAL_PASSWORD` 同时是 session 与 OIDC 事务 cookie 的 HMAC 密钥，不能再缺失或用其他 secret 代替。
- session 与 OIDC 事务共用同一 secret（`INITIAL_PASSWORD`），但 signed value 带独立用途前缀（session `s1.`、OIDC 事务 `tx1.`），读取时校验前缀，防止跨 cookie 改名重放；不要据此认为它们使用不同 secret。
- Passkey 挑战 cookie 也共用同一 secret，前缀为 `pk1.`。
- cookie 只保存 opaque identity（`userpass:<username>`、`cloudflare:<subject>` 或 `passkey:<username>`），不保存 token 或 claims。

**Cloudflare Access**

Cloudflare 登录走 Access SaaS OIDC，配置流程见官方文档：[Generic OIDC SaaS application](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/saas-apps/generic-oidc-saas/)。同时配置 `CLOUDFLARE_ACCESS_TEAM_DOMAIN`、`CLOUDFLARE_ACCESS_CLIENT_ID`、`CLOUDFLARE_ACCESS_CLIENT_SECRET` 才会注册 provider；缺任一项时登录页不显示对应入口，`GET /api/auth/oidc/providers` 返回空列表。

在 Cloudflare Zero Trust dashboard 创建应用：

1. `Zero Trust` > `Access controls` > `Applications` > `Create new application` > `SaaS application`，类型选 `OIDC`。
2. Scopes 选择 `openid`、`email`、`profile`。
3. `Redirect URLs` 登记生产与本地地址：
   - 生产：`https://memos.geektr.cloud/api/auth/oidc/cloudflare/callback`
   - 本地（当前）：`http://localhost:5173/api/auth/oidc/cloudflare/callback`
4. 开启普通 PKCE，保留 client secret；不要开启 `Allow PKCE without Client Secret`。
5. Access policy 使用 `Allow` + `Include` + `Emails`，填 `geektheripper@gmail.com`。
6. 创建时保存 `Client Secret`，并记录 `Client ID`。

配置到 Worker：

- `CLOUDFLARE_ACCESS_TEAM_DOMAIN`：team domain，在 `Zero Trust` > `Settings` 查找，形如 `team.cloudflareaccess.com`（也接受完整 `https://` URL）；issuer 为 `https://team.cloudflareaccess.com/cdn-cgi/access/sso/oidc/<clientId>`。
- `CLOUDFLARE_ACCESS_CLIENT_ID` / `CLOUDFLARE_ACCESS_CLIENT_SECRET`：上一步保存的 client 凭据。
- 必须显式配置 `PUBLIC_ORIGIN`：本地为 `http://localhost:5173`，生产为 `https://memos.geektr.cloud`。Vite 下 Worker 看到的请求 origin 可能丢失 5173 端口，自动推导会得到 `http://localhost/...`，与 Access 登记的 redirect URL 不符。
- scope 为 `openid email profile`；身份取 ID token 的 `sub`，邮箱取 `email` claim。Access 不保证提供 `email_verified` 或 `name`，代码不依赖这两个字段。
- 这是 Access SaaS 的 OIDC 登录，不走自托管 Access 的 `Cf-Access-Jwt-Assertion`。
- 邮箱白名单写死为 `geektheripper@gmail.com`（小写归一后严格比较），其他身份重定向到 `/login?error=forbidden`，不写 session。
- 本地没有真实 IdP 时不要伪造成功回调；只验证配置缺失时的 UI、userpass 与匿名只读路径。真实 IdP 的授权往返、回调 URL 与 cookie 行为需在部署环境逐个 provider 跑通；新增其他 provider 需要自行配置并验证。

**Passkey（手动单凭据）**

Passkey 用于验证 WebAuthn 登录流程，不是通用凭据管理。静态配置只保留一把凭据，注册结果要手工写入 env，改动后必须重启 / 重新部署才生效。两个值都配置后登录页才显示“使用 Passkey 登录”按钮，`GET /api/auth/passkey/status` 返回 `{ enabled: true }`；未配置时注册仍可用，但登录端点返回 503。

本地流程：

1. `pnpm dev` 启动开发服务器，并在 `.dev.vars` 显式设置 `PUBLIC_ORIGIN=http://localhost:5173`，确认访问地址也是 `http://localhost:5173`。不要用 `127.0.0.1`，它不是有效的 WebAuthn RP ID；也不要依赖 Worker 自动推导 origin，Vite 下可能丢端口。
2. 用 `INITIAL_USER` + `INITIAL_PASSWORD` 或 Cloudflare Access 登录。
3. 打开 `/auth`，在“Passkey · 手动注册”区点击“注册 Passkey”，完成系统对话框。
4. 分别复制页面给出的两行，写入 `apps/kitchen-sink/.dev.vars`：

   ```dotenv
   PASSKEY_CREDENTIAL_ID=<register 返回的 id>
   PASSKEY_PUBLIC_KEY=<register 返回的 public_key>
   ```

5. 重启 Worker（重新 `pnpm dev`），退出当前 session，再从登录页用 Passkey 登录。

生产环境必须使用 HTTPS，并显式配置 `PUBLIC_ORIGIN=https://memos.geektr.cloud`；`PASSKEY_CREDENTIAL_ID` / `PASSKEY_PUBLIC_KEY` 通过 Dashboard 或 `wrangler` 配置为 Worker vars，然后重新部署。origin / rpID 变化会让已注册凭据失效，需要重新注册。

限制：`counter` 固定为 0，不做克隆检测；没有凭据列表、删除或多用户绑定。撤销或轮换只需清空 / 替换这两个 env 值并重启，不提供运行时撤销接口。注册成功后不会自动更新 env，也不会自动让登录生效。challenge 存在签名 cookie 中，响应读取后由浏览器侧删除；它不是服务端原子一次性，已捕获的 cookie 在 5 分钟有效期内仍有重放窗口。

**PGP 授权 Passkey（动态凭据）**

在静态 `PASSKEY_*` 之外，可以用 OpenPGP detached 签名匿名注册额外的 Passkey 凭据。`INITIAL_PUBLIC_KEY` 是唯一信任起点，留空时 `/api/auth/pubkey/*` 返回 JSON 404（关闭），匿名 attestation 关闭，旧的手动流程保持不变。

支持的公钥来源：

```dotenv
# GitHub / GitLab 账号（拉取 https://github.com/<user>.gpg 或 gitlab.com 对应文件）
INITIAL_PUBLIC_KEY=github:geektr
# 或 inline armored 公钥（可以粘贴多段）
# INITIAL_PUBLIC_KEY="-----BEGIN PGP PUBLIC KEY BLOCK-----..."
# 也支持：
# gitlab:username
# https://example.com/pubkey.asc
# user@example.com            （WKD）
# ubuntu:0x<16 位 long key id>（也接受 40/64 位 fingerprint）
# openpgp:<16 位 long key id 或 40/64 位 fingerprint>
```

keyserver 只接受 16 位 hex long ID（可带 `0x`）；完整 fingerprint 匹配 primary 或其 signing subkey，解析结果里的 `fingerprint` 始终是 primary。

本地流程：

1. 在 `.dev.vars` 设置 `INITIAL_PUBLIC_KEY=github:...`（或上表其它形式），并保持 `PUBLIC_ORIGIN=http://localhost:5173`；重启 `pnpm dev`。
2. 打开 `/auth`。匿名即可，“PGP 授权 Passkey · 匿名注册”区会加载公钥列表；默认选中第一把，选择器用 Long Key ID（单把时不可切换），详情展示完整 fingerprint 与复制按钮、armored key 及签名命令。
3. 填用户名（可点建议按钮；名字只进入签名消息，不落库），点“创建 Passkey”完成系统对话框。此步只拿匿名 attestation 的 `{ id, public_key }`，不写 session、不自动登录。
4. 页面生成 `${uuidv7}:${username}:${credential.id}:${credential.public_key}` 消息和 gpg 命令。在本地终端执行（可加 `> proof.sig`），把 `-----BEGIN PGP SIGNATURE-----` 开头的 binary detached armor 文本粘贴回页面：

   ```sh
   echo -n '<消息>' | gpg --local-user '<fingerprint>' --detach-sign --armor
   ```

   消息以 `-` 开头或含反斜杠时，页面会自动改用 `printf '%s' '<消息>' | gpg ...` 保字节；以页面显示的命令为准。textmode 签名不被接受。

5. 点“使用 Passkey 注册”。验签通过后 credential id 加入当前 Worker 内存，登录页 Passkey 状态立即刷新；退出 session 后可直接用新 Passkey 登录。

补充行为：

- 公钥解析在首个 `/api/auth/pubkey/*` 请求上下文启动（resolver 以 `autoStart: false` 构造，由 middleware 调用 `ensureStarted()`），避免 Workers global scope 异步 I/O；首个 GET 可能先返回 `loading`，随后变 `ready`。
- “刷新公钥”调用 `POST /api/auth/pubkey/refresh`，匿名可用、没有内置限流；刷新失败时保留旧缓存并返回错误。
- 动态凭据只在当前 isolate 内存中：Worker 重启、部署更新或 isolate 漂移后失效，需要重新走一遍；多 isolate 部署下各实例的凭据集合可能不一致。
- 消息内嵌 UUIDv7 时间戳，有效窗口 5 分钟（允许 60 秒未来偏移）；同一个 60 秒容忍也用于 OpenPGP 签名创建时间，当前 key 的 revoked / expiry 仍按真实时间判断。窗口内可重放。credential id 是幂等键：重复提交同 id 同公钥不新增，同 id 不同公钥返回 409。
- 验签只认 binary detached 签名；armor 里即使有多个签名 packet，只要所选 primary key 或其 signing subkey 至少一个有效即通过，其它 key 的 packet 不会导致失败。
- `attestationType: "none"` 的匿名 attestation 不证明客户端持有 Passkey 私钥，也不是授权；唯一授权是 PGP 签名绑定 credential id 与 public key，验签成功后才把凭据加入 store。OpenPGP 只在 Worker 侧加载，SPA 不含 `openpgp`。
- 想生成新的静态 `PASSKEY_*` 时，旧的“Passkey · 手动注册”流程仍可登录后使用。

**访问策略**

- `/api/auth/*` 公开（登录、登出、`me`、OIDC、Passkey 与 PGP 授权注册流程）。
- `GET` / `HEAD` 匿名放行；其他方法必须带有效 session，否则 401。
- 前端隐藏写按钮只是交互，不构成安全边界；服务端校验才是。

`wrangler.jsonc` 的 `vars` 只放非秘密值（`INITIAL_USER`）与空字符串占位（用于 `wrangler types` 识别 secret 名）。真实 secret 通过 `wrangler secret put` 或本地 `.dev.vars` 注入，不要提交到仓库。

## 常用命令

根 `package.json` 的脚本委托给具体 app，或通过 `pnpm -r` 扇出：

| 命令                                           | 作用                                                                    |
| ---------------------------------------------- | ----------------------------------------------------------------------- |
| `pnpm dev`                                     | kitchen-sink 开发服务器（Workers 运行时 + 本地 D1）                     |
| `pnpm build`                                   | `vue-tsc --build` 类型检查 + `vite build`                               |
| `pnpm preview`                                 | 构建后用 `wrangler dev` 预览                                            |
| `pnpm deploy`                                  | 禁用部署的保护命令；Kitchen Sink / memos 永不部署                       |
| `pnpm type-check`                              | `pnpm -r type-check`，所有包                                            |
| `pnpm test` / `pnpm test:run`                  | Vitest（watch / 单次）                                                  |
| `pnpm lint`                                    | `pnpm -r lint`（包含 `eslint --fix` 与 `prettier --write`，会改写文件） |
| `pnpm docs:dev` / `docs:build` / `docs:deploy` | acrux-docs 文档站；`dev` / `build` 会先构建 registry                    |

App 专属脚本用 `pnpm --filter kitchen-sink <script>`，或进入 `apps/kitchen-sink` 直接运行，例如 `cf-typegen`、`drizzle-kit generate`。组件包的检查与 `registry:build` 用 `pnpm --filter @geektr.cloud/acrux-ui <script>`。

注意：`apps/acme-hub` 已被 pnpm workspace 的 `!apps/acme-hub` 显式排除，不进入根 lockfile，也不受 `pnpm -r` 影响；它的依赖与命令在独立仓库内处理。面向单个应用的操作仍优先用 `pnpm --filter <app> <script>`。

## 数据库

Schema 在 `apps/kitchen-sink/server/db/schema.ts`，类型由 `$inferSelect` / `$inferInsert` 推导。改表时同步 `server/core/<entity>/schema.ts`（`assert<Equals<...>>` 会在 zod 与 drizzle 漂移时报错），再生成并应用本地迁移。Kitchen Sink / memos 永不部署，也不执行生产迁移：

```sh
cd apps/kitchen-sink
pnpm drizzle-kit generate
pnpm exec wrangler d1 execute main --local --file=drizzle/<migration>/migration.sql
```

主键使用应用层 UUIDv7，时间戳由数据库生成；详细工作流和 SQLite 注意事项见 [AGENTS.md](AGENTS.md)。

## 组件包与 registry

`packages/acrux-ui/src/components/acrux-ui/**` 与相邻的 `ui/**` 是唯一权威源，按 `base` / `display` / `fields` / `page` / `actions` 五组及独立 `auth` 模块装载。workspace 应用从 `@geektr.cloud/acrux-ui/<group>`、`@geektr.cloud/acrux-ui/auth` 和 `@geektr.cloud/acrux-ui/ui/<primitive>` 导入源码；`apps/acrux-docs` 生成并发布同一源码的 shadcn-vue registry，外部 Vue UI 只通过 registry 分发。kitchen-sink 负责真实业务与后端集成 dogfood，其 `src/assets/main.css` 通过 `@source` 扫描组件模块；acrux-docs 的 Component reference / State Matrix 负责全部纯 Web 组件展示与交互验收。`Notice` 的 `filled` 默认 `false`，保持透明背景；需要轻微区块强调时才开启对应状态色的 `/1` 淡背景。完整 API 与紧凑排版规则见 [acrux-ui 规范](docs/acrux-ui.md) 和 [registry 文档](apps/acrux-docs/packages/registry.md)。

外部消费端在 `components.json` 中配置命名空间：

```json
{
  "style": "reka-lyra",
  "iconLibrary": "lucide",
  "registries": {
    "@acrux": "https://acrux.geektr.cloud/r/acrux-ui/v0/{name}.json"
  }
}
```

然后安装：

```sh
pnpx shadcn-vue add @acrux/page
```

## 文档

- [AGENTS.md](AGENTS.md) — 面向编码 agent 的操作规则、目录边界与验证方式
- [CONTEXT.md](CONTEXT.md) — 项目特有的领域术语与概念边界
- [docs/adr/](docs/adr/) — 难以逆转的架构决策记录
- [RELEASING.md](RELEASING.md) — npm、OIDC、GitHub Release 与 registry 发布顺序
- [skills/use-acrux/SKILL.md](skills/use-acrux/SKILL.md) — 面向消费方 agent 的安装、集成与排错工作流；这是版本控制的权威源，实际使用时复制或链接到 OpenCode 的项目级 `.opencode/skills/use-acrux/` 或全局 skill 目录
- [apps/acrux-docs](apps/acrux-docs/) — 文档站源码；线上站点与 registry：<https://acrux.geektr.cloud>
