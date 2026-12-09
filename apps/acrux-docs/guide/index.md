# 介绍

本页面向准备评估或集成 Acrux 的 Vue 与 Hono 开发者。读完后，你可以选择需要的 npm 模块和 registry item，并理解前端集合与服务端路由之间的契约。本页介绍架构与能力边界；安装和第一个可运行示例见[快速开始](/guide/getting-started)。

Acrux 是从 [cfworker-template](https://github.com/geektr-cloud/cfworker-template) 沉淀的全栈增删改查（CRUD）范式。它连接 Vue 响应式集合、Hono JSON API、Drizzle 与 Cloudflare D1，并提供一层有明确状态和交互约定的 Vue 组件。

## 选择公共包与分发方式

Acrux 支持按需集成，不要求一次采用整个技术栈。按你的任务选择：

| 任务                               | 选择                                         | 文档                                                                          |
| ---------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------- |
| 管理异步状态、校验或前端集合。     | npm 模块 `@geektr.cloud/acrux-core`          | [core 参考](/packages/core)                                                   |
| 创建 Hono 与 Drizzle 路由。        | npm 模块 `@geektr.cloud/acrux-server`        | [server 参考](/packages/server)                                               |
| 在自己的仓库中编辑 Vue 组件源码。  | shadcn-vue registry 的 `@acrux/<group>`      | [UI 源码参考](/packages/ui) · [组件参考](/components/)                        |
| 添加认证 UI。                      | registry 的 `@acrux/auth`                    | [UI Registry 指南](/packages/registry)                                        |
| 使用认证协议、Passkey 或 OpenPGP。 | npm 模块 `@geektr.cloud/acrux-auth`          | [npm 包说明](https://www.npmjs.com/package/@geektr.cloud/acrux-auth)          |
| 统一 ESLint 与 Prettier 配置。     | npm 模块 `@geektr.cloud/acrux-eslint-config` | [npm 包说明](https://www.npmjs.com/package/@geektr.cloud/acrux-eslint-config) |

`@geektr.cloud` 是 npm scope，`@acrux` 只是 registry namespace，两种名称不能互换。core、server 和 auth 是通过 npm 分发的 source-only 模块：`exports` 直接指向 TypeScript 源码，由宿主构建工具编译，不提供 `dist` 入口。Vue SFC 只通过 registry 把可编辑源码写入你的项目。ESLint 配置包发布 JavaScript 与类型声明，不采用 source-only 模式。

## 理解前后端集合契约

前端集合与服务端路由工厂按列表形态一一对应。两端通过实体的 `{ id }` 和 Standard Schema 校验契约协作，数据库实例、表定义与 schema 都由你的应用注入。

下表列出三组对应关系：

| 前端集合                 | 服务端工厂              | `GET /` 响应            | 适用场景                               |
| ------------------------ | ----------------------- | ----------------------- | -------------------------------------- |
| `useCachedCollection`    | `createCrudRoutes`      | `Row[]`                 | 需要缓存并在多个视图共享的小型全集。   |
| `usePaginatedCollection` | `createPaginatedRoutes` | `{ items, total }`      | 需要页码、总页数和 offset 分页的列表。 |
| `useCursorCollection`    | `createCursorRoutes`    | `{ items, nextCursor }` | 需要追加下一页的游标列表。             |

三种集合都提供条目读取、创建或更新（upsert）和删除流程，但刷新策略不同：cached 集合在写成功后更新内存；paginated 集合重拉当前页；cursor 集合从头刷新。详细参数与返回元组见 [core 参考](/packages/core)。

## 组件分层

Acrux UI 位于 shadcn-vue 基础原语与业务视图之间。五组应用组件负责数据呈现、受控编辑、页面状态和多步流程；基础原语只负责单控件结构与变体。

每个[组件参考页](/components/)都先展示组件状态，再提供 registry 安装命令与始终展开的本地导入源码，最后列出公共契约。认证 UI 通过独立的 `@acrux/auth` item 分发；认证协议、session、Passkey/OpenPGP 和浏览器 helper 由 npm 模块 `@geektr.cloud/acrux-auth` 提供。

## 下一步

根据你的任务继续阅读：

- 要运行第一个异步状态示例，参见[快速开始](/guide/getting-started)。
- 要连接前端集合与 Hono API，参见 [core 参考](/packages/core)和 [server 参考](/packages/server)。
- 要安装 Vue 组件或核对语义状态，参见[组件参考](/components/)和 [UI Registry 指南](/packages/registry)。
