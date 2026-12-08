# 介绍

本页面向准备评估或集成 Acrux 的 Vue 与 Hono 开发者。读完后，你可以选择需要的公共包和组件分发方式，并理解前端集合与服务端路由之间的契约。本页介绍架构与能力边界；安装和第一个可运行示例见[快速开始](/guide/getting-started)。

Acrux 是从 [cfworker-template](https://github.com/geektr-cloud/cfworker-template) 沉淀的全栈增删改查（CRUD）范式。它连接 Vue 响应式集合、Hono JSON API、Drizzle 与 Cloudflare D1，并提供一层有明确状态和交互约定的 Vue 组件。

## 选择集成路径

Acrux 支持按需集成，不要求一次采用整个技术栈：

- 只需要异步状态、校验或前端集合时，安装 `@geektr.cloud/acrux-core`。
- 只需要 Hono 与 Drizzle 路由工厂时，安装 `@geektr.cloud/acrux-server`。
- 需要版本化 Vue 组件依赖时，安装直接发布源码的 npm 包 `@geektr.cloud/acrux-ui`。
- 需要在自己的仓库中编辑组件源码时，通过 shadcn-vue registry 安装 `@acrux/base` 等组 item。
- 需要认证 UI、Passkey、OpenPGP 或服务端认证工具时，安装 `@geektr.cloud/acrux-auth`。

`@geektr.cloud` 是 npm scope，`@acrux` 只是 registry namespace。两种名称不能互换。UI 的 npm 包由宿主构建工具编译；registry 则把可编辑源码写入你的项目。

## 公共包

下表列出五个公开 npm 包及其职责：

| 包                                  | 职责                                                          | 文档                                                                          |
| ----------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `@geektr.cloud/acrux-core`          | 异步状态、Hono 响应适配、Standard Schema 校验与三种前端集合。 | [core 参考](/packages/core)                                                   |
| `@geektr.cloud/acrux-server`        | CRUD、offset 分页、cursor 分页路由工厂与 HTTP 工具。          | [server 参考](/packages/server)                                               |
| `@geektr.cloud/acrux-auth`          | 认证 UI、Passkey、OpenPGP 与服务端认证工具。                  | [npm 包说明](https://www.npmjs.com/package/@geektr.cloud/acrux-auth)          |
| `@geektr.cloud/acrux-ui`            | 五组应用组件、基础原语与公共流程 helper。                     | [包参考](/packages/ui) · [组件参考](/components/)                             |
| `@geektr.cloud/acrux-eslint-config` | 共享 ESLint flat config 与 Prettier 配置。                    | [npm 包说明](https://www.npmjs.com/package/@geektr.cloud/acrux-eslint-config) |

core、server、auth 和 UI 是 source-only 包：`exports` 直接指向 TypeScript 或 Vue 源码，不提供 `dist` 入口。宿主构建工具负责编译这些源码。ESLint 配置包发布 JavaScript 与类型声明，不采用这一模式。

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

每个[组件参考页](/components/)都提供安装命令、公共契约、State Matrix 和实际运行源码。认证组件不属于 registry；registry 只分发 Acrux UI。

## 下一步

根据你的任务继续阅读：

- 要运行第一个异步状态示例，参见[快速开始](/guide/getting-started)。
- 要连接前端集合与 Hono API，参见 [core 参考](/packages/core)和 [server 参考](/packages/server)。
- 要安装 Vue 组件或核对语义状态，参见[组件参考](/components/)和 [UI Registry 指南](/packages/registry)。
