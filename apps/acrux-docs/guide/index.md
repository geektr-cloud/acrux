# 介绍

Acrux 是从 [cfworker-template](https://github.com/geektr-cloud/cfworker-template) 中沉淀的一套**全栈类型安全 CRUD 范式**，贯穿前端响应式集合到 D1 / Drizzle。

它以 pnpm monorepo 分发为五个公开包加一套 registry：

- **[@geektr.cloud/acrux-core](/packages/core)** — 前端抽象层（`useAsyncState` / `useCachedCollection` / `useValidation` / `useHonoApi`）。
- **[@geektr.cloud/acrux-server](/packages/server)** — 服务端 `createCrudRoutes` 工厂 + HTTP / 校验工具。
- **[@geektr.cloud/acrux-auth](https://www.npmjs.com/package/@geektr.cloud/acrux-auth)** — 认证 UI、Passkey / OpenPGP 与服务端认证工具。
- **[@geektr.cloud/acrux-ui / UI Registry](/packages/registry)** — source-only 组件包与 shadcn-vue registry 双分发（源在 packages/acrux-ui，acrux-docs 托管）。
- **[@geektr.cloud/acrux-eslint-config](https://www.npmjs.com/package/@geektr.cloud/acrux-eslint-config)** — 共享 ESLint flat config 与 Prettier 配置。

核心理念：前端 `useCachedCollection` 与后端 `createCrudRoutes` 是**对称镜像**，两端只共享 `{ id }` + Standard Schema 这一隐式契约。

::: warning 占位内容
本页为骨架，内容待补全。
:::
