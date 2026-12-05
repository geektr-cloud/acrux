# @geektr.cloud/acrux-server

Acrux 的 Hono + Drizzle 服务端抽象：CRUD、offset/cursor 分页、校验与 HTTP 工具。

```sh
pnpm add @geektr.cloud/acrux-server
```

这是 **source-only** 包：入口直接指向 TypeScript 源码，消费者需要能够编译 TypeScript 的 bundler。Hono、Drizzle ORM 与 Zod 等通过 peer dependencies 提供。

```ts
import { createCrudRoutes, createCursorRoutes, createPaginatedRoutes, HttpErr } from "@geektr.cloud/acrux-server";
```

完整说明见 [Acrux 文档](https://acrux.geektr.cloud/packages/server)与[仓库](https://github.com/geektr-cloud/acrux)。
