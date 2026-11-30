# 介绍

Acrux 是从 [cfworker-template](https://github.com/geektr-cloud/cfworker-template) 中沉淀的一套**全栈类型安全 CRUD 范式**，贯穿前端响应式集合到 D1 / Drizzle。

它以 pnpm monorepo 分发为两个包加一套 registry：

- **[@acrux/core](/packages/core)** — 前端抽象层（`useAsyncState` / `useCachedCollection` / `useValidation` / `useHonoApi`）。
- **[@acrux/server](/packages/server)** — 服务端 `createCrudRoutes` 工厂 + HTTP / 校验工具。
- **[@acrux/ui / UI Registry](/packages/registry)** — source-only 组件包与 shadcn-vue registry 双分发（源在 packages/acrux-ui，acrux-docs 托管）。

核心理念：前端 `useCachedCollection` 与后端 `createCrudRoutes` 是**对称镜像**，两端只共享 `{ id }` + Standard Schema 这一隐式契约。

::: warning 占位内容
本页为骨架，内容待补全。
:::