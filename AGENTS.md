# AGENTS.md

面向在本仓库工作的编码 agent。项目简介见 [README.md](README.md)，领域术语见 [CONTEXT.md](CONTEXT.md)，架构决策见 [docs/adr/](docs/adr/)。本文件只写操作规则、目录边界与验证方式。

## 工作区边界

- `apps/kitchen-sink/` — 唯一应用与真实后端集成 dogfood 宿主，只验证服务器和后端交互；纯 Web 组件展示由 acrux-docs 承担。`server/`、`src/`、`drizzle/`、`wrangler.jsonc`、各 tsconfig 都可改。
- `apps/acrux-docs/` — VitePress 文档站，同时是 registry 的发布宿主。
- `packages/acrux/` — `@geektr.cloud/acrux-core`（前端集合 / 异步 / 校验抽象）。
- `packages/acrux-server/` — `@geektr.cloud/acrux-server`（CRUD / 分页 / cursor 路由工厂与 HTTP 工具）。
- `packages/acrux-ui/` — 私有 workspace UI 模块（五组应用组件、独立 auth 模块、shadcn 基础原语与 registry manifest 的唯一权威源）；不发布 npm。
- `packages/eslint-config/` — 共享 ESLint flat config + Prettier 配置。
- `apps/acme-hub/` — 被 `.gitignore` 排除的**独立仓库 checkout**，不是本仓库内容，有自己的 git / `AGENTS.md` / ADR。pnpm workspace 用 `!apps/acme-hub` 显式排除：它不进入根 lockfile，也不受根 `pnpm -r` 影响，依赖与命令都在独立仓库内处理。

生成物只通过对应命令重建，不手改：

- `apps/kitchen-sink/worker-configuration.d.ts` ← `pnpm cf-typegen`
- `apps/kitchen-sink/drizzle/**/migration.sql` ← `pnpm drizzle-kit generate`
- `apps/acrux-docs/public/r/**` ← `pnpm --filter @geektr.cloud/acrux-ui registry:build`
- `apps/acrux-docs/tests/e2e/**-snapshots/**` ← `pnpm --filter acrux-docs test:e2e:update`（审查差异后作为视觉基线提交；提交到 main 的基线统一通过 `Update E2E snapshots` workflow 在 CI Ubuntu/Chromium 中生成并下载 artifact，避免本地渲染环境差异）

`@geektr.cloud/acrux-core`、`@geektr.cloud/acrux-server` 与 `@geektr.cloud/acrux-auth` 是公开 source-only 包（`exports` 指向 `src/`）。`packages/acrux-ui` 是私有 workspace 源码模块。不要给它们加构建步骤或 `dist` 入口；Vue SFC 只通过 registry 对外分发。

## 命令

包管理器 pnpm 11.5；Node `^22.12.0`、`^24.0.0` 或 `>=26.0.0`。根脚本委托给 app，或通过 `pnpm -r` 扇出。

- `pnpm dev` / `pnpm build` / `pnpm preview` — kitchen-sink（仅本地验证）
- **Kitchen Sink / memos 永不部署**：禁止根 `pnpm deploy`、`pnpm --filter kitchen-sink deploy`、对 memos 执行 `wrangler deploy`，以及为其创建生产 D1/KV、配置生产 secrets 或做生产 bootstrap。acrux-docs 可独立部署。
- `pnpm type-check` — 所有包
- `pnpm test` / `pnpm test:run` — Vitest（watch / 单次）；agent 用 `test:run`
- `pnpm lint` — `eslint --fix` + `prettier --write`，会改写文件
- `pnpm docs:dev` / `pnpm docs:build` / `pnpm docs:deploy` — acrux-docs；`dev` / `build` 会先构建 registry，`dev` 同时监听 UI 源码并重建 registry
- `pnpm --filter acrux-docs test:e2e` — 对生产构建运行三浏览器交互与 Chromium 视觉基线；先执行 docs build 并安装 Playwright 浏览器

公开发布四个非 UI 包、OIDC 与 GitHub Release 时按 [RELEASING.md](RELEASING.md) 执行；npm publish 必须先于依赖新包的 registry 上线。

单 app 脚本：`pnpm --filter kitchen-sink <script>`。以下在 `apps/kitchen-sink` 内运行：

- `pnpm drizzle-kit generate` — 生成迁移
- `pnpm exec wrangler d1 execute main --local --file=drizzle/<migration>/migration.sql` — 应用到本地 D1；`--remote` 应用到生产
- `pnpm cf-typegen` — 由 `wrangler.jsonc` 重生成 `worker-configuration.d.ts`

组件包用 `pnpm --filter @geektr.cloud/acrux-ui <script>`；`registry:build` 编译到 `apps/acrux-docs/public/r/acrux-ui/v0/`。

验证顺序：受影响包的 `type-check` → `test:run` → 需要时 `lint`，再验证 kitchen-sink 集成。根 `pnpm lint` 会扇出到所有 workspace importer 并改写文件，一般不要直接跑。Vitest 分别发现 `apps/kitchen-sink/{server,src}/**/*.test.ts` 与 `packages/acrux-ui/src/**/*.test.ts`（含 PEM 测试）；没有 Worker 路由级集成测试环境。

## 实体与数据层

每个实体是 `apps/kitchen-sink/server/core/<entity>/` 下的自包含目录：

```
schema.ts   zod 4 字段 → 基础对象 → assert<Equals<...>> → newItem → create/upsert API schema
index.ts    export * as <entity> from "./schema";          （client-safe barrel）
routes.ts   Hono 路由；导入 @server/db，只在 server/index.ts 通过显式 /routes 路径挂载
```

`index.ts` 绝不能 re-export `routes.ts`；否则 `@server/db` → `cloudflare:workers` 会被拖进 SPA bundle。

**schema.ts 顺序**：字段级 zod 定义 → 与 drizzle `$inferSelect` 一一对应的基础对象 → `assert<Equals<z.infer<typeof <entity>>, <Entity>>>()`（`tsafe`）→ `export type` → `newItem` → `create.body` / `upsert.body`。DB 管理的 `createdAt` / `updatedAt` 要留在基础对象里满足 assert，再从 create/upsert 中 `.omit()`。

**数据约定**：

- 主键是 `text` + 应用层 UUIDv7（`$defaultFn(() => uuidv7())`），`ORDER BY id` ≈ 创建顺序，cursor 分页以 id 为游标。
- 时间戳由 DB 侧 `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')` 生成；`updatedAt` 另加 `$onUpdate`，只对 `db.update()` 生效。
- zod 4：用 `z.uuid()`（不用 `z.string().uuid()`）、`z.json()`（任意 JSON 列）。
- `noUncheckedIndexedAccess` 开启；索引访问要处理 `undefined`。

**路由工厂**：三个工厂共享 5 个写/读端点，只有 `GET /` 不同，且与前端集合 hook 一一对应：

| 工厂                    | 前端 hook                | `GET /`                                          |
| ----------------------- | ------------------------ | ------------------------------------------------ |
| `createCrudRoutes`      | `useCachedCollection`    | 全量 `Row[]`                                     |
| `createPaginatedRoutes` | `usePaginatedCollection` | `?page&limit&filter` → `{ items, total }`        |
| `createCursorRoutes`    | `useCursorCollection`    | `?cursor&limit&filter` → `{ items, nextCursor }` |

- `filterWhere: (filter: string) => SQL | undefined` 把前端的不透明 filter 串翻译为 WHERE；offset 工厂同时用于列表与 `count()`。
- 默认字段注入 / 写前改写用 `beforeCreate` / `beforeUpdate`（返回 `Partial<TCreate>` 浅合并）；写后副作用用 `afterCreate` / `afterUpdate`；级联清理用 `beforeDelete`；列表行富化用批量 `serialize`（避免 N+1）。
- 非 JSON 请求/响应（multipart、Range 流）或非 CRUD 形态才手写 `new Hono()`（或链到 `crudBase`），并复用 `paginatedList` / `cursorList` / `paramId` / `HttpErr` / `clampLimit` / `validJson`。
- 错误统一 `throw HttpErr(status, message)`；`ErrorHandler` 在 `server/index.ts` 注册，序列化为 `{ status, error }`。
- `/api/*` 默认经过 `requireAuth`；`/api/auth/*` 按路径前缀放行。新增路由组挂载在 `server/index.ts` 的通配 SPA 兜底之前。

**改表流程**：

1. 改 `server/db/schema.ts`。
2. 同步 `server/core/<entity>/schema.ts`。
3. `pnpm drizzle-kit generate`。
4. `pnpm exec wrangler d1 execute main --local --file=drizzle/<migration>/migration.sql`。
5. Kitchen Sink / memos 永不部署，不执行 `--remote` 生产迁移或生产资源初始化。
6. `pnpm type-check`。

SQLite 注意：`ALTER TABLE ADD COLUMN ... NOT NULL DEFAULT '<literal>'` 可用；不能原地改列的 DEFAULT，需 `CREATE TABLE` → `INSERT … SELECT` → `DROP` → `RENAME`，并重建索引。

**新增实体**：表 → `schema.ts` → `index.ts` → `routes.ts`（工厂）→ 挂载 → 迁移 → `src/stores/<entity>.ts` → `src/views/<entity>/`（Page / List / Editor 必有，需要时加 DetailPage；参考 `src/views/memo/` 或 `src/views/type/`）→ 路由。

## 前端

- 别名：`@/*` → `src/*`，`@server/*` → `server/*`。
- **导入边界**：SPA 可以**值导入** client-safe 的 `@server/core/<entity>`（该 barrel 只来自 `schema.ts`，用于取 zod、`newItem`、类型）；禁止值导入 `@server/db`、`@server/index`、`@server/core/<entity>/routes`、`@server/middlewares`，这些会把 Worker 运行时拉进前端。其余 `@server/*` 导入用 `import type`（例如 `AppType`）。
- Store：`src/stores/<entity>.ts` 用对应的 `use*Collection` + `useHonoApi` 包成 Pinia store。cached 集合的 `maxAge` 必填。hook 返回**元组**，不是对象访问器：
  - `const [items, status, refresh] = useAll()`（cached）
  - paginated 的 `useAll()` 额外返回 `page`；cursor 的额外返回 `cursor`
  - `const [form, issues, status, submit] = useUpsert(idRef)`
  - `useRemoval(idRef)` → `Removal<T>` 元组，直接传给 `<RemovalBtn :ctx="removal" />`
  - 详情页 `RemovalBtn` 必须用 `v-show` 而非 `v-if` 保持挂载，否则缓存移除详情项会使 `removed` 事件丢失。
- 基础 hook：`useAsyncState(promise, initial, opts?)` → `[Ref<T>, { loading, error }, reload]`；`useHonoApi(fn)` 把 Hono RPC 调用包成异步函数；`useValidation(form, schema)` 暴露 `errors` / `valid` / `validate`。
- 页面外壳：`<PageEntry>` / `<PageDetail>` 的 `title` 必填；`loading` / `error` 与各状态文案 props 控制呈现，`PageEntry` 用 `items` 判空，`PageDetail` 用 `empty` 开关，`backTo` / `backLabel` 透传给 `BackBtn`。用户意图走 emits（`PageEntry` 的 `create` / `retry`，`PageDetail` 的 `retry`）；默认插槽放内容，另有 `actions` / `skeleton` / `error` / `empty` 插槽。目标 API 见 [`docs/acrux-ui.md`](docs/acrux-ui.md)。
- acrux-ui 五组（目标职责，详见 [`docs/acrux-ui.md`](docs/acrux-ui.md)）：`base/` 是跨组小型行为原语；`display/` 负责数据呈现与复制/展开/下载/二维码等附属动作；`fields/` 负责受控值编辑与选择；`page/` 负责布局及 loading/error/empty/content；`actions/` 负责确认、删除与模态表单等多步流程。独立 `auth/` 承载认证 UI，不属于五组。优先用组 barrel，不要重复裸 `<Button size="icon">` + svg。kitchen-sink 从 `@geektr.cloud/acrux-ui/<group>`、`@geektr.cloud/acrux-ui/auth` 与 `@geektr.cloud/acrux-ui/ui/<primitive>` 导入，不保留本地组件 shim；外部消费全部通过 registry 本地源码。
- shadcn 基础组件在 `packages/acrux-ui/src/components/ui/`（在该包被 ESLint ignore）。在 `packages/acrux-ui` 运行 `shadcn-vue add` 或手改 `ui/**` 后**立刻** `pnpm --filter @geektr.cloud/acrux-ui lint`，把 shadcn 自带的格式重写折叠掉。
- Vue 组件名默认必须多词（`vue/multi-word-component-names`）。acrux-ui 的单词组件用 `<!-- eslint-disable vue/multi-word-component-names -->` 显式豁免（如 `Icon.vue`、`Select.vue`），或在 barrel 用别名导出多词文件名。

## acrux-ui 与 registry

- **规范**：唯一详细目标是 [`docs/acrux-ui.md`](docs/acrux-ui.md)。新增或修改组件必须遵守：只用语义 token（不写 zinc/red/cyan 等色阶）；保持方角与单一紧凑密度；图标按钮提供 `aria-label`；只从组 barrel 暴露公共 API；不引入规范外的依赖或抽象。该文是目标规范，当前源码未全部达标，审计按文逐项修正。
- **权威源**：`packages/acrux-ui/src/components/acrux-ui/**`（五组与独立 `auth`）及相邻的 `src/components/ui/**`。包自身运行完整 type-check / test / lint；kitchen-sink 通过私有 workspace 的 `@geektr.cloud/acrux-ui` 验证真实业务与后端集成，不保留 re-export shim 或第二份源码。
- **包入口**：根入口 re-export 五组；组入口是 `@geektr.cloud/acrux-ui/<group>`；认证 UI 是 `@geektr.cloud/acrux-ui/auth`；基础原语入口是 `@geektr.cloud/acrux-ui/ui/<primitive>`。这些 exports 只供内部 workspace 编译，包保持 private，不发布 npm、不加 dist 或构建入口。
- **清单**：`packages/acrux-ui/registries/acrux-ui.json`，按文件夹一项（`base`、`display`、`fields`、`page`、`actions`、`auth`）。`files[].path` 保持 `src/components/acrux-ui/<group>/...`；跨组依赖写成 `@acrux/<item>`，基础 shadcn 依赖用裸名（`button`、`table`）；npm 直接依赖（含源码直接使用的类型包）放 `dependencies`。所有 `@geektr.cloud/*` 依赖统一使用对应 minor range，每个 item 写 `meta.acruxVersion`；`registry:build` 会先校验版本与文件。
- **构建**：`pnpm --filter @geektr.cloud/acrux-ui registry:build`，`cwd` 固定在 `packages/acrux-ui`，产物写入 `apps/acrux-docs/public/r/acrux-ui/v0/`。`acrux-docs` 的 `dev` / `build` 会先跑它再跑 VitePress，顺序不能反。
- **发布**：`acrux-docs` 把 `public/` 原样带入产物，同域托管在 `/r/acrux-ui/v0/{name}.json`（生产 `acrux.geektr.cloud`）。
- **registry 消费**：在消费端 `components.json` 配 `style: "reka-lyra"`、`iconLibrary: "lucide"` 与 `registries`，再 `pnpx shadcn-vue add @acrux/<item>`。不要在消费端 `components.json` 写 `"font"`，它会在每次 add 时重复注入 Google Fonts `@import`。
- **本地端到端验证**：构建后把 `apps/acrux-docs/public/r/` 用静态服务器（例如 `python3 -m http.server 8799`）起起来，临时把消费端 `registries` 指向 `http://127.0.0.1:8799/acrux-ui/v0/{name}.json`，验证完改回生产 URL。
- **改组件**：改源与 barrel → 更新 manifest 全字段（`description` / `files` / `dependencies` / `registryDependencies`）→ 包内 `type-check` / `test:run` / 需要时 `lint` → `registry:build` 并抽查产物中的源文件与依赖 → 公共行为变化同步 `apps/acrux-docs/.vitepress/catalog/entries/` 的 Component reference / State Matrix；影响真实后端集成时再更新 kitchen-sink 页面 → 提醒 registry 消费者重新 add 并合并。新增公共组件或 primitive family 必须补参考条目；`acrux-docs catalog:check` 会比对真实公共导出。包内跨组引用用 `../<group>`，组内到基础组件用 `../../ui/<primitive>`，`ui/` 内部跨原语用 `../<primitive>`。这些相对路径依赖标准兄弟物理布局，不能改回 `@/components/*`。
- **CLI 配置**：在 `packages/acrux-ui` 运行 shadcn-vue。其 `components.json` 的 `tailwind.css` 指向 `../../apps/kitchen-sink/src/assets/main.css`，只定位宿主唯一主题；不为 registry build 复制主题或新建第二份全局 CSS。
- shadcn-vue 2.9.0：`shadcn-vue diff [component]` 是只读核对本地 ui 与 registry 差异的命令；列出的差异需人工分辨是否为格式差异。`add` 的帮助里虽列出 `--dry-run` / `--diff` / `--view`，但这些选项仍未实现，不要依赖。`shadcn-vue migrate cn` 可把直接使用 clsx/tailwind-merge 的代码迁到官方 `cn` 包。
- 2.9 的 ui 源码直接从 `cn` 包导入 `{ cn }`。新加的 ui 组件不要从 `@/lib/utils` 引 `cn`。

## skills

- `skills/<name>/SKILL.md` 是版本控制、评审与分发的权威源，不保证被 OpenCode 自动加载；实际使用需复制或链接到项目级 `.opencode/skills/<name>/` 或全局 skill 目录。`use-acrux` 只覆盖消费方接入，不替代本文件的内部开发规则。
- 公共安装方式、版本、exports/barrel、公共 API、registry manifest、auth client/server 边界或宿主 Tailwind 责任变化时，同步审查并更新 `skills/use-acrux/SKILL.md` 与对应评测；内部重构和不可见 bugfix 不强制更新。安装示例默认不锁版本，发版时检查是否出现旧版本硬编码。
- skill 的 `name` 与目录一致，frontmatter 至少含 `name` / `description`，正文接近 500 行时拆 `references/`。事实优先级为 package manifest → 公共 barrel / 包 README → registry manifest → 源码；目标规范与 ADR 只承担各自职责。
- 修改 `use-acrux` 后运行可用的 `skill_validate`、仓库相对链接检查及 npm / registry / auth 三类评测，另检查内部开发、发布与普通 Vue 项目的 near-miss。评测输出放临时目录，不提交；未执行的验证明确标注。

## 其他规则

- **生成文件**：不手改 `worker-configuration.d.ts`；加 binding 或配置时先改 `wrangler.jsonc`，再 `pnpm cf-typegen`。当前绑定：`DB`（D1 `main`）、`kv`、`ASSETS`。非秘密 var：`INITIAL_USER`（默认 `root`）、`PUBLIC_ORIGIN`（必须显式：本地 `http://localhost:5173`，生产 `https://memos.geektr.cloud`；Vite 下请求 origin 可能丢端口）、`CLOUDFLARE_ACCESS_TEAM_DOMAIN`（Access team domain，形如 `<team>.cloudflareaccess.com`）、`PASSKEY_CREDENTIAL_ID` / `PASSKEY_PUBLIC_KEY`（静态 Passkey 单凭据，未配置时登录不启用）、`INITIAL_PUBLIC_KEY`（PGP 授权 Passkey 的信任起点，空则关闭动态注册与 `/api/auth/pubkey`）。secret：`INITIAL_PASSWORD`（必填；登录密码与 cookie 签名密钥）、`CLOUDFLARE_ACCESS_CLIENT_ID` / `CLOUDFLARE_ACCESS_CLIENT_SECRET`（`CLOUDFLARE_ACCESS_TEAM_DOMAIN` 与两者齐备才启用 Cloudflare Access OIDC）。`wrangler.jsonc` 只为 secret 名保留空字符串占位。
- **依赖**：增删用 `pnpm add` / `pnpm uninstall`（同时更新 `package.json` 与 lockfile）；不要手改依赖后跑 `pnpm install`，除非 CLI 表达不了并说明原因。跨 major 升级单独验证。
- **Lint / 格式**：所有包共用 `@geektr.cloud/acrux-eslint-config`；改规则只改 `packages/eslint-config`。不要用与共享 Prettier 配置冲突的手工格式。
- **提交**：不做 `git commit` / `push` / `reset` / `rebase` 等写操作，除非任务明确授权。

## 认证

- 协议层用 `@geektr.cloud/acrux-auth`，不要重写 login / OIDC / cookie 逻辑。SPA 从该包根入口值导入 Passkey 客户端 helper、PubKey keys / refresh / register 客户端传输 helper 与 client-safe proof-message helper / 限额常量（以及公开纯类型）；`AuthLogin` / `PubKeyClient` 在内部 workspace 从 `@geektr.cloud/acrux-ui/auth` 导入，外部消费使用 registry 的 `@acrux/auth` 本地源码。Worker 从 `@geektr.cloud/acrux-auth/server` 导入。禁止 SPA 值导入 `./server`。
- 路由：`/api/auth/login`、`/logout`、`/me`（userpass）、`/api/auth/oidc/providers`、`/:provider/start`、`/:provider/callback`、`/api/auth/passkey/status`、`/register/options|verify`、`/login/options|verify`，以及 `/api/auth/pubkey/keys`、`/refresh`、`/register`。`/api/auth/*` 始终公开；passkey / pubkey 包内自行校验 session / origin / JSON。
- Passkey 凭据来自 per-isolate 内存 store：`server/core/auth/passkey.ts` 用 `createPasskeyCredentialStore` 把静态 `PASSKEY_CREDENTIAL_ID` / `PASSKEY_PUBLIC_KEY` 作为 seed，并把同一个 store 同时传给 `createPasskeyRoutes` 与 pubkey 路由。只有 `INITIAL_PUBLIC_KEY` 非空时 `allowAnonymousRegistration: true`。这几个名字只在 `wrangler.jsonc` 留空字符串占位，由 `pnpm cf-typegen` 生成类型；真实值走 `.dev.vars` 或 Worker vars，不要读或改本地 secret 文件。本地必须显式 `PUBLIC_ORIGIN=http://localhost:5173`，生产为 `https://memos.geektr.cloud`。
- PGP 授权注册：`server/core/auth/pubkey.ts` 在 `INITIAL_PUBLIC_KEY` 非空时以 `createPubKeyResolver(source, { autoStart: false })` 构造 resolver，绝不在 module global 发 fetch；`/api/auth/pubkey/*` 前的 Hono middleware 在每个请求上下文调用 `ensureStarted()`，首个请求触发解析，之后幂等。未配置时挂载统一返回 JSON 404 的 disabled 路由（SPA 兜底会把未匹配的 GET 变成 HTML 200），前端以 404 区分“未配置”。匿名 attestation 只返回 `{ id, public_key }`，不写 session；只有 `POST /register` 验签通过才把凭据 `add` 进内存 store。凭据不保存 username、不落库，重启 / 部署 / isolate 漂移后失效；不要添加 refresh 鉴权或伪造成功。
- `openpgp` 只在 `@geektr.cloud/acrux-auth/server` 值导入；registry 的 `PubKeyClient` 只展示命令与收集签名，不执行也不验签。SPA 不得值导入 server 入口，避免把 OpenPGP 与 Worker 依赖打进前端。
- 旧的“登录后手动注册、复制 `PASSKEY_*` 到 env”流程保留，登录成功写 `passkey:<username>` session。没有凭据管理、多用户绑定、conditional UI 或自动登录；`counter` 固定 0。手动注册与 PGP 授权页面的组装保持 app-local，可复用认证 UI 由 `@acrux/auth` 分发。
- 授权策略：`GET` / `HEAD` 匿名放行；其他方法必须 `session.get` 有效，否则 `HttpErr(401)`。前端隐藏写入口只是交互，不是安全边界。
- Cloudflare 登录走 Access SaaS OIDC：`CLOUDFLARE_ACCESS_TEAM_DOMAIN` + `CLOUDFLARE_ACCESS_CLIENT_ID` / `CLOUDFLARE_ACCESS_CLIENT_SECRET` 三项齐备才注册；scope 为 `openid email profile`，身份取 ID token 的 `sub` 与 `email`，不走自托管 Access 的 `Cf-Access-Jwt-Assertion`。
- session 只写 opaque identity（`userpass:<username>`、`cloudflare:<subject>`、`passkey:<username>`）；OIDC 只允许写死的 `geektheripper@gmail.com`（小写归一），其他身份跳 `/login?error=forbidden` 且不写 session。session、OIDC transaction 与 Passkey challenge 共用 secret，靠 signed value 的 `s2.` / `tx1.` / `pk1.` 用途前缀隔离，不能改名复用或假设使用不同 secret。
- 认证配置文件在 `apps/kitchen-sink/server/core/auth/`，中间件在 `server/middlewares/auth.ts`。不要把 secret 传到前端或写进日志。
