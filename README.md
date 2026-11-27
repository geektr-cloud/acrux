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
  eslint-config/  @acrux/eslint-config  共享 ESLint flat config + Prettier 配置
```

`@acrux/core`、`@acrux/server` 是 **source-only** 包：`exports` 直接指向 `src/index.ts`，没有构建步骤，Vite 与 vue-tsc 直接编译源码。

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

本地 Worker 需要 `API_TOKEN`。在 `apps/kitchen-sink/.dev.vars`（已被 git 忽略）中配置，例如：

```sh
API_TOKEN=dev-token
```

然后启动开发服务器：

```sh
cd ../..
pnpm dev
```

打开终端输出的本地地址，用用户名 `root` + 上面设置的 `API_TOKEN` 登录。界面文案为 zh-CN。

`pnpm dev` 通过 `@cloudflare/vite-plugin` 运行真实 Worker 代码和本地 D1，没有独立的 Node 服务端。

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
