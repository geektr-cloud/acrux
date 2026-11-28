# Arcux

Arcux 是一个 pnpm monorepo，沉淀一套 **Cloudflare Workers 上的全栈类型安全 CRUD 范式**：Vue 3 SPA 与 Hono JSON API 跑在同一个 Worker 里，D1（SQLite）+ Drizzle 负责持久化；前端的集合抽象与服务端的路由工厂抽成 `@acrux/*` workspace 包复用；展示层组件通过 shadcn-vue registry 以源码分发。

仓库里同时包含一个穷尽演示这些能力的参考应用、一个托管文档与 registry 的 VitePress 站点，以及可复用的抽象包。

## 仓库布局

```
apps/
  kitchen-sink/   参考应用：Vue 3 SPA + Hono API + D1，现有 memo / type /
                  attachment 三类实体。部署为 `memos` Worker
                  （memos.geektr.cloud），同时是 acrux-ui registry 的权威源。
  acrux-docs/     VitePress 文档站；构建并同域托管 registry JSON
                  （acrux.geektr.cloud/r/acrux-ui/v0/）。
  acme-hub/       独立 checkout 的 registry 消费者，被 .gitignore 排除，
                  不属于本仓库内容。
packages/
  acrux/          @acrux/core           Vue 集合 / 异步 / 校验抽象（元组式 API）
  acrux-server/   @acrux/server         CRUD / 分页 / cursor 路由工厂 + HTTP / 校验工具
  acrux-auth/     @acrux/auth           认证 UI（AuthLogin）+ 服务端 userpass / session / OIDC 工具
  eslint-config/  @acrux/eslint-config  共享 ESLint flat config + Prettier 配置
```

`@acrux/core`、`@acrux/server`、`@acrux/auth` 是 **source-only** 包：`exports` 直接指向 `src/`，没有构建步骤，Vite 与 vue-tsc 直接编译源码。`@acrux/auth` 通过 `./server` 入口隔离 Hono / openid-client 依赖，SPA 只能从根入口导入。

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
```

`INITIAL_USER` 缺省为 `root`；`INITIAL_PASSWORD` 必填，缺失时 Worker 拒绝启动（无法签名 cookie）。

然后启动开发服务器：

```sh
cd ../..
pnpm dev
```

打开终端输出的本地地址，用 `INITIAL_USER` + `INITIAL_PASSWORD` 登录。界面文案为 zh-CN。未登录可以浏览列表与详情，创建、修改、删除需要登录。

`pnpm dev` 通过 `@cloudflare/vite-plugin` 运行真实 Worker 代码和本地 D1，没有独立的 Node 服务端。

## 认证

登录协议由 workspace 包 `@acrux/auth` 提供：userpass 路由、Cloudflare Access OIDC 路由与 signed session cookie。SPA 只从包根入口取 `AuthLogin` 组件，协议与 cookie 代码只在 Worker 侧。

**凭据与 session**

- 初始账号由 `INITIAL_USER`（默认 `root`）与必需的 `INITIAL_PASSWORD` 决定，没有注册流程，也不落库。
- `INITIAL_PASSWORD` 同时是 session 与 OIDC 事务 cookie 的 HMAC 密钥，不能再缺失或用其他 secret 代替。
- session 与 OIDC 事务共用同一 secret（`INITIAL_PASSWORD`），但 signed value 带独立用途前缀（session `s1.`、OIDC 事务 `tx1.`），读取时校验前缀，防止跨 cookie 改名重放；不要据此认为它们使用不同 secret。
- cookie 只保存 opaque identity（`userpass:<username>` 或 `cloudflare:<subject>`），不保存 token 或 claims。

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
- 生产必须显式配置 `PUBLIC_ORIGIN=https://memos.geektr.cloud`，用于推导回调地址；本地留空时使用当前请求 origin。
- scope 为 `openid email profile`；身份取 ID token 的 `sub`，邮箱取 `email` claim。Access 不保证提供 `email_verified` 或 `name`，代码不依赖这两个字段。
- 这是 Access SaaS 的 OIDC 登录，不走自托管 Access 的 `Cf-Access-Jwt-Assertion`。
- 邮箱白名单写死为 `geektheripper@gmail.com`（小写归一后严格比较），其他身份重定向到 `/login?error=forbidden`，不写 session。
- 本地没有真实 IdP 时不要伪造成功回调；只验证配置缺失时的 UI、userpass 与匿名只读路径。真实 IdP 的授权往返、回调 URL 与 cookie 行为需在部署环境逐个 provider 跑通；新增其他 provider 需要自行配置并验证。

**访问策略**

- `/api/auth/*` 公开（登录、登出、`me`、OIDC 流程）。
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
| `pnpm deploy`                                  | 构建并部署 kitchen-sink（生产）                                         |
| `pnpm type-check`                              | `pnpm -r type-check`，所有包                                            |
| `pnpm test` / `pnpm test:run`                  | Vitest（watch / 单次）                                                  |
| `pnpm lint`                                    | `pnpm -r lint`（包含 `eslint --fix` 与 `prettier --write`，会改写文件） |
| `pnpm docs:dev` / `docs:build` / `docs:deploy` | acrux-docs 文档站；`dev` / `build` 会先构建 registry                    |

App 专属脚本用 `pnpm --filter kitchen-sink <script>`，或进入 `apps/kitchen-sink` 直接运行，例如 `cf-typegen`、`registry:build`、`drizzle-kit generate`。

注意：`apps/acme-hub` 已被 pnpm workspace 的 `!apps/acme-hub` 显式排除，不进入根 lockfile，也不受 `pnpm -r` 影响；它的依赖与命令在独立仓库内处理。面向单个应用的操作仍优先用 `pnpm --filter <app> <script>`。

## 数据库

Schema 在 `apps/kitchen-sink/server/db/schema.ts`，类型由 `$inferSelect` / `$inferInsert` 推导。改表时同步 `server/core/<entity>/schema.ts`（`assert<Equals<...>>` 会在 zod 与 drizzle 漂移时报错），再生成并应用迁移：

```sh
cd apps/kitchen-sink
pnpm drizzle-kit generate
pnpm exec wrangler d1 execute main --local --file=drizzle/<migration>/migration.sql   # 本地
pnpm exec wrangler d1 execute main --remote --file=drizzle/<migration>/migration.sql # 部署前
```

主键使用应用层 UUIDv7，时间戳由数据库生成；详细工作流和 SQLite 注意事项见 [AGENTS.md](AGENTS.md)。

## 组件 registry

`apps/kitchen-sink/src/components/acrux-ui/**` 是 shadcn-vue registry 的权威源，按 `base` / `display` / `fields` / `page` / `actions` 五组装载。`apps/acrux-docs` 通过构建脚本组织 registry 生成与发布。

在消费端 `components.json` 中配置命名空间：

```json
{
  "registries": {
    "@acrux": "https://acrux.geektr.cloud/r/acrux-ui/v0/{name}.json"
  }
}
```

然后安装：

```sh
npx shadcn-vue add @acrux/page
```

## 文档

- [AGENTS.md](AGENTS.md) — 面向编码 agent 的操作规则、目录边界与验证方式
- [CONTEXT.md](CONTEXT.md) — 项目特有的领域术语与概念边界
- [docs/adr/](docs/adr/) — 难以逆转的架构决策记录
- [apps/acrux-docs](apps/acrux-docs/) — 文档站源码；线上站点与 registry：<https://acrux.geektr.cloud>
