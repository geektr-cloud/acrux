---
name: use-acrux
description: 仅用于在外部 Vue、Hono 或 Cloudflare Workers 宿主项目中消费、安装、集成和排查 Acrux。凡任务涉及 @geektr.cloud/acrux-core/server/auth/eslint-config 的 npm 接入，或 @acrux/base/display/fields/page/actions/auth 的 registry 接入，包括 TypeScript/Vue SFC 编译、Tailwind、shadcn MCP、认证 client/server 边界，都应主动使用。覆盖非 UI source-only npm 包、全部 Vue UI 的 registry 源码和可选 shadcn MCP。若位于 Acrux monorepo，或要求修改 Acrux 源码、版本、发布、release workflow 或部署其 apps，绝不调用，改用 AGENTS.md 与 RELEASING.md。
---

# 使用 Acrux

目标是在宿主项目得到可安装、可类型检查、可构建的集成，而不是复制完整文档。先选择消费方式，再核对当前公共契约，最后验证宿主工具链。

## 1. 选择消费方式

| 需求                                            | 选择                                |
| ----------------------------------------------- | ----------------------------------- |
| 版本化集合、服务端、认证协议与 transport/helper | 从 npm 安装 `@geektr.cloud/acrux-*` |
| 可编辑的 Vue UI，包括 AuthLogin / PubKeyClient  | 用 shadcn-vue 安装 `@acrux/<item>`  |
| 跨 module 共享 DTO 与纯类型                     | 使用 npm 包的独立类型子路径         |

`@geektr.cloud` 是 npm scope；`@acrux` 只是 shadcn registry namespace。不要按同一个名字替换它们。

npm 包由宿主 bundler 编译，编辑依赖应通过升级版本完成。registry 写入宿主源码，后续升级要重新 add 并合并本地修改。

## 2. 核对当前公共契约

开始编码前，按任务读取当前事实来源，避免从记忆中的 API 生成代码：

1. 版本、exports、dependencies、peer dependencies：对应包的 `package.json`。
2. 公共 API：显式 barrel 与包 README；未导出的 helper 没有兼容承诺。
3. registry 文件与依赖：`packages/acrux-ui/registries/acrux-ui.json`。
4. 当前行为：公开 barrel 与源码；未导出的内部 helper 没有兼容承诺。

本技能不锁定版本。安装时使用当前发布版本，并在交付中报告实际验证过的版本。

## 3. 准备 source-only 工具链

core、server、auth 直接发布 TypeScript 源码，不发布 Vue SFC；registry 写入宿主的全部 UI 副本包含 TypeScript 与 Vue SFC。宿主需要：

- ESM 与 TypeScript 感知的 bundler，例如 Vite。
- UI/auth 的 Vue SFC 编译插件与相应类型检查。
- TypeScript 报告显式 `.ts` import 错误时，在 `noEmit` 类型检查配置中启用 `allowImportingTsExtensions`。
- 直接运行源码入口，不寻找或补建 `dist`，也不要求先构建这些包。

acrux-eslint-config 是例外：它发布 JS 与 `.d.ts`，不要求宿主编译 TypeScript。

## 4. 安装 npm 包

按能力安装，不要把所有包无差别塞进每个项目。除 Bun 项目使用 `bun` / `bunx` 外，命令一律使用 `pnpm` / `pnpx`，不要混用 `npx` 或 `npm exec`：

```sh
pnpm add @geektr.cloud/acrux-core
pnpm add @geektr.cloud/acrux-server
pnpm add @geektr.cloud/acrux-auth
pnpm add -D @geektr.cloud/acrux-eslint-config eslint
```

npm 的 acrux-auth 只提供协议、session、Passkey/OpenPGP、transport/helper 和共享类型；AuthLogin 与 PubKeyClient 统一走第 6 节的 `@acrux/auth`。按 `package.json` 补齐 peers；server 当前要求精确的 `drizzle-orm@1.0.0-rc.6`，不要假设任意 Drizzle 版本都可替换。

### core 与 server 的对应关系

| 前端                     | 服务端                  | `GET /` 返回            |
| ------------------------ | ----------------------- | ----------------------- |
| `useCachedCollection`    | `createCrudRoutes`      | 全量 `Row[]`            |
| `usePaginatedCollection` | `createPaginatedRoutes` | `{ items, total }`      |
| `useCursorCollection`    | `createCursorRoutes`    | `{ items, nextCursor }` |

```ts
import { useCachedCollection, useHonoApi } from "@geektr.cloud/acrux-core";
import { createCrudRoutes, ErrorHandler, HttpErr } from "@geektr.cloud/acrux-server";
```

集合 hook 返回元组；cached 集合必须传 `maxAge`。服务端 `db`、Drizzle table 和 zod schema 由宿主注入，包不会自动创建 D1、实体目录或 Pinia store。需要写前/写后行为时使用工厂的 `beforeCreate`、`beforeUpdate`、`afterCreate`、`afterUpdate`、`beforeDelete`，列表富化使用批量 `serialize`。

### ESLint 与 Prettier

```js
import acruxEslintConfig from "@geektr.cloud/acrux-eslint-config";

export default acruxEslintConfig();
```

```json
{
  "prettier": "@geektr.cloud/acrux-eslint-config/prettier"
}
```

## 5. Web / Worker 实践偏好

以下是经过实际应用验证的偏好，按场景采用，不把它们当成每个项目的强制模板：

- **D1 主键与索引**：需要时间序或 cursor 的实体使用应用层生成的 `text` UUIDv7 主键，改善索引插入局部性，并让 `ORDER BY id` 近似创建顺序；不要把它理解为整表聚簇或固定幅度的提速。按真实 `WHERE` / `JOIN` / `ORDER BY` 建索引，覆盖反向关联与表达式查询。
- **列表与集合**：列表富化使用批量 `serialize(rows)` + `inArray` / join，避免 N+1。按集合形态选择 cached / offset / cursor，小集合设置 TTL、搜索防抖，服务端钳制 `limit`。
- **列表操作**：列表项的操作能力统一放在操作栏，以图标按钮呈现；图标含义不够直观时提供悬浮提示。会产生副作用的操作先通过 popover 二次确认，再执行。
- **客户端边界**：共享实体 barrel 只导出 client-safe 内容，`AppType` 等使用 `import type`，路由经显式 server-only 入口挂载，避免数据库和 Worker 依赖进入 SPA。
- **异步状态与导航**：请求统一经 `useHonoApi` / `useAsyncState` 管理 data/loading/error/retry。参数化详情路由监听 `id` 变化，并重载该记录及其关联请求。
- **Worker 后台可靠性**：仅把允许失败的非关键工作放入 `executionCtx.waitUntil`，关键写入仍 `await`。并发或幂等写入使用唯一约束、条件更新和回读校验；Cron/批处理使用到期索引、稳定排序、小批量和逐项失败隔离。
- **出站调用**：Worker fetch 与长轮询设置明确 timeout/deadline，并转换成可处理错误，阈值按上游 SLA 选择。

## 6. 用 registry 安装可编辑组件

### 确认 shadcn MCP 环境

涉及 registry 浏览、搜索或安装时，先识别当前 MCP client，核对 shadcn server 的配置、连接状态和当前会话工具，并确认 `components.json` 包含 `@acrux`：

- 已连接时使用 MCP 浏览和搜索；组件写入与版本跟随仍执行本技能的合并和验证规则。
- 未配置时，报告检测到的 client、项目级配置位置和状态，询问用户是否安装。规划或执行集成前读取 [配置 shadcn-vue MCP](references/shadcn-mcp.md)；只有用户明确确认后才代为合并配置、重连并验证。已配置但未连接时，经用户同意修复。
- 用户不安装或 client 不支持时，继续下面的 CLI 流程，本次任务不重复询问。

MCP 是可选项，不改变 npm scope 与 registry namespace 的分工。配置写入不等于当前会话已连接；需要重启时明确报告待重连验证。

### 配置 registry

在消费端 `components.json` 合并以下配置；`tailwind.css` 继续使用宿主自己的 CSS 路径：

```json
{
  "style": "reka-lyra",
  "iconLibrary": "lucide",
  "registries": {
    "@acrux": "https://acrux.geektr.cloud/r/acrux-ui/v0/{name}.json"
  }
}
```

安装所需完整组：

```sh
pnpx shadcn-vue add @acrux/base @acrux/display @acrux/fields @acrux/page @acrux/actions
# 需要认证 UI 时另装：
pnpx shadcn-vue add @acrux/auth
```

保持标准兄弟布局：

```text
src/components/acrux-ui/<group>/
src/components/ui/<primitive>/
```

应用只从 registry 副本的组 barrel 或基础原语 barrel 导入：

```ts
import { Text } from "@/components/acrux-ui/base";
import { CodeBlock, Notice, defineAsyncView, registerCodeLanguage } from "@/components/acrux-ui/display";
import { Select, TextArea } from "@/components/acrux-ui/fields";
import type { TextAreaCodec } from "@/components/acrux-ui/fields";
import { PageEntry } from "@/components/acrux-ui/page";
import { RemovalBtn } from "@/components/acrux-ui/actions";
import { AuthLogin, PubKeyClient } from "@/components/acrux-ui/auth";
import { Button } from "@/components/ui/button";
```

组件内部的跨组与基础原语引用保持相对路径。不要移动 `ui/`、省略 registry dependencies，或把组件内部的相对 import 改成宿主 alias。宿主负责主题、Tailwind、router/modal 运行时；registry 不会自动注册它们。

### 组件行为

`CodeBlock` 默认纯文本，`language` 启用懒加载高亮，内置 bash/json/yaml/markdown；`maxHighlightLength` 默认 262144 个字符。下游用 `registerCodeLanguage("python", () => import("shiki/langs/python.mjs"), ["py"])` 增加语言，无需修改组件副本；名称或别名冲突会报错，失败或超限回退纯文本。

动态视图用 `defineAsyncView(() => import("./View.vue"), { loadingText, errorText, retryLabel })` 获得一致的加载、局部错误和重试边界；重试只重跑 loader。需要自定义状态组件时才使用底层 `createAsyncLoaderRetry`。

`TextArea` 默认编辑字符串，`codec="json"` 使用内置 JSON，也可注入稳定的泛型 `{ format, parse }` codec；`parse` 失败时保留草稿和最后的有效 model。不要为了序列化修改只处理字符串的 primitive `Textarea`。

`RemovalBtn` 的确认层默认使用 destructive 变体和红色 Trash2 图标。通用 `ConfirmPopover` 默认仍是 secondary + Check；只有危险操作才显式传 `confirmVariant="destructive"`。需要文字确认/取消按钮时，两者都使用 `actionLayout="buttons"`。

组件复用按职责选择：`CopyTag` 保留可复制标签语义并共享内部 ValueDisplay；`Notice` 在 Alert 之上提供 tone、图标、role 和 actions 策略；fields `Select` 在 primitive Select 之上提供泛型 items、异步状态、清除与字段无障碍。原 `VSeparator` 已删除，直接使用 `@/components/ui/separator` 的 `as="span" orientation="vertical" class="mx-1"`，不要继续从 base 导入它。

### 额外检查

- `fields` 与 `actions` 的 npm 依赖是带 minor range 的 `@geektr.cloud/acrux-core`，`auth` 同样使用带 minor range 的 `@geektr.cloud/acrux-auth`，不使用 `workspace:` 或 `file:`。
- 图标库是 `lucide`，对应 npm 包 `@lucide/vue`。
- 基础 UI 直接使用 `cn` 包，不要求宿主创建 `@/lib/utils`。
- 不在 `components.json` 添加 `"font"`，避免每次 add 重复注入 Google Fonts。
- registry 不携带完整主题、字体或全局 CSS。
- 升级时重新 add 并人工合并本地修改；`shadcn-vue diff [component]` 可辅助核对，格式差异需人工判断。不要依赖 add 帮助中尚未实现的 `--dry-run`、`--diff`、`--view`。

## 7. 配置宿主 UI 运行时

宿主需要提供：

- `background`、`foreground`、`muted`、`border`、`primary`、`info`、`success`、`warning`、`destructive` 等语义 token，以及明暗值和对应 `--color-*` Tailwind 映射。
- 使用路由组件时注册 `vue-router`。
- 使用模态组件时注册 `vue-final-modal` 并引入 `vue-final-modal/style.css`。
- 确保 Tailwind 扫描 registry 写入的 `src/components/acrux-ui/**` 与 `src/components/ui/**`，包括 `acrux-ui/auth`。按宿主 CSS 位置补充 `@source`；路径由宿主文件布局决定。npm 的 acrux-auth 不含 Vue SFC，不需要为其配置 UI 源码扫描。

## 8. 保持 auth client/server 边界

认证 UI 与协议分开导入。`AuthLogin` / `PubKeyClient` 只从 registry 副本引入；npm 根入口不再导出 Vue SFC。

```ts
import { AuthLogin, PubKeyClient } from "@/components/acrux-ui/auth";

// SPA：仅从 client-safe npm 根入口取 transport/helper。
import { authenticatePasskey, buildPubKeyCredentialProofMessage, registerPasskey } from "@geektr.cloud/acrux-auth";

// Worker：仅服务端入口。
import {
  createAuthSession,
  createPasskeyRoutes,
  createPubKeyPasskeyRoutes,
  createRequireAuth,
} from "@geektr.cloud/acrux-auth/server";

// 纯 PubKey 类型也可从子路径导入。
import type { ResolvedPubKey } from "@geektr.cloud/acrux-auth/pubkey-types";
```

SPA 出现 Hono、OpenPGP、`openid-client` 或 Node runtime 时，先检查是否值导入了 `./server`。OpenPGP 只在服务端模块图加载；secret、token 和 claims 不传到前端或写入日志。

`PubKeyClient` 只展示待签名消息、公钥与命令并收集签名，不执行 gpg、不联网、不验签。签名验证和授权决策只能由服务端完成。完整参数、安全限制和当前 API 以 acrux-auth README 为准。

## 9. 验证与排错

至少运行宿主已有的类型检查和生产构建；涉及 registry 时，在干净目录实际执行 add，而不是只检查 JSON 可下载。报告未执行的验证，不把安装成功等同于样式或运行时验证成功。

按症状定位：

- **无法处理 `.ts` / `.vue`**：检查 source-only bundler、Vue 插件和 `allowImportingTsExtensions`。
- **registry 相对 import 失败**：检查兄弟目录、漏装的 registry dependencies 和被改写的相对路径。
- **fields/actions 类型解析失败**：检查 npm 的 `@geektr.cloud/acrux-core` 是否安装。
- **图标或基础组件异常**：核对 `reka-lyra`、`lucide` 与 `@lucide/vue`。
- **样式缺失**：检查 registry 本地源码（含 auth）、语义 token 和 `--color-*` 映射，不要扫描不存在的 npm UI。
- **模态或路由异常**：检查宿主插件注册及 `vue-final-modal/style.css`。
- **SPA 打入服务端依赖**：检查 auth 根入口与 `./server` 是否混用。

## 深入参考

- [Acrux 术语与边界](https://github.com/geektr-cloud/acrux/blob/main/CONTEXT.md)
- [core 包说明](https://github.com/geektr-cloud/acrux/blob/main/packages/acrux/README.md)
- [server 包说明](https://github.com/geektr-cloud/acrux/blob/main/packages/acrux-server/README.md)
- [registry 安装与公共 API](https://acrux.geektr.cloud/packages/registry)
- [auth 完整 API 与安全限制](https://github.com/geektr-cloud/acrux/blob/main/packages/acrux-auth/README.md)
