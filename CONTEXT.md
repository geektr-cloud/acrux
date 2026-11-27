# Arcux

Arcux 是仓库与工作区的名字，承载一套在 Cloudflare Workers 上运行的全栈 CRUD 范式，以及它的参考应用、文档站和组件分发。本文件只定义项目特有的语言与边界，不记录实现或操作步骤。

## 身份与命名

**Arcux**:
本仓库与工作区的名字（`geektr-cloud/arcux`），指整个项目，不指单个包或组件。
_Avoid_: 用 Acrux 指仓库

**Acrux**:
框架与分发物的品牌：`@acrux/core`、`@acrux/server`、`@acrux/eslint-config`、`@acrux/*` registry 命名空间，以及文档站展示的名字。它不指仓库本身。
_Avoid_: 用 Arcux 指这些包

**kitchen-sink**:
参考应用的架构层身份：目录 `apps/kitchen-sink`、workspace 包名和 `pnpm --filter` 目标。它存在的目的是穷尽演示 Acrux 的能力，并充当 acrux-ui registry 的权威源。
_Avoid_: 把它当成真实业务应用

**memos**:
同一个参考应用的自我身份：一个 flomo 风格的轻量记事应用。Worker 部署名、生产域名 `memos.geektr.cloud`、D1 binding、memo 业务实体与 UI 文案都沿用这个名字。
_Avoid_: 用 memos 指 registry 源或整个 monorepo

## 参考应用的业务实体

**Memo**:
参考应用的核心业务对象：一条带标题、正文、链接、分类、标签与置顶/归档状态的短记录。
_Avoid_: 笔记、post

**Type**:
Memo 的 0..1 分类，UI 文案为「分类」。一个 memo 可以不属于任何分类；一个分类可以关联多个 memo。
_Avoid_: Category；标签（标签是 memo 内的字符串数组，不是独立实体）

**Attachment**:
独立的附件实体，保存文件名、大小与 MIME 类型。附件可以与多个 memo 关联，也可以不关联任何 memo。
_Avoid_: 把附件当成 memo 的内嵌字段

**附件关联**:
Attachment 与 Memo 之间的多对多关系。删除 memo 或 attachment 时，关联关系一并清理。
_Avoid_: 归属、从属

## 架构边界

**Entity（实体）**:
一个可 CRUD 的业务对象，以及它在服务端目录中自包含的定义：数据形状、校验、客户端可用的入口和服务端路由。
_Avoid_: Model、资源

**Client-safe barrel**:
实体目录中可被 SPA 值导入的入口。它只暴露能在浏览器运行的定义（schema、类型、空表单初始值），不触碰 Worker 运行时。
_Avoid_: 把服务端路由或数据库访问算作 client-safe

**Server-only module**:
只能在 Worker 侧值导入的模块，例如实体路由、数据库实例、中间件和 Hono app；它们依赖 `cloudflare:workers` 运行时。
_Avoid_: 在 SPA 中值导入这些模块

**Source-only package**:
`exports` 直接指向 `src/index.ts`、不产出构建物的 workspace 包。消费方直接编译它的 TypeScript 源码。
_Avoid_: 预构建包、dist 包

**Collection（集合抽象）**:
前后端共享的集合操作范式，有三种形态：缓存全集（cached）、offset 分页（paginated）、cursor 分页（cursor）。前端以 hook 暴露，服务端以对应的路由工厂镜像；两者通过 `{ id }` 与 Standard Schema 形成隐式契约。
_Avoid_: 把三种形态合并成一个通用分页接口

## 组件分发

**acrux-ui**:
`apps/kitchen-sink/src/components/acrux-ui/` 下按角色分组的展示层组件，既是参考应用真实使用的界面，也是 shadcn-vue registry 的权威源。
_Avoid_: 把它当成独立的 npm 包

**Registry item**:
registry 的安装单位，按 acrux-ui 的文件夹分组：`base`、`display`、`fields`、`page`、`actions`。一次安装得到该组的完整源码。
_Avoid_: 单文件 item

**Registry source**:
kitchen-sink 中真实使用并维护的 acrux-ui 组件副本，是组件内容的唯一权威来源。
_Avoid_: 把构建产物当 source

**Registry host**:
acrux-docs。它负责把 registry source 与清单发布成同域 JSON，并提供文档站。
_Avoid_: 把 host 与 source 混为一谈

**Manifest**:
`apps/kitchen-sink/registries/acrux-ui.json`，声明每个 registry item 包含的文件、npm 依赖，以及 shadcn 基础组件或其它 registry item 依赖。
_Avoid_: 用 manifest 指构建产物

**Consumer**:
通过 `shadcn-vue add @acrux/<item>` 把 registry 组件作为可编辑源码装进自己项目的应用。`apps/acme-hub` 是一个独立的消费者仓库，不属于本仓库。
_Avoid_: 把 consumer 当成 workspace 包

**Dogfood**:
参考应用真实使用自己要发布的 acrux-ui 组件，使 registry 源持续经过实际运行、类型检查和 lint。
_Avoid_: 把 dogfood 理解成测试套件
