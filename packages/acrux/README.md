# @geektr.cloud/acrux-core

Acrux 的 Vue 集合、异步状态与 Standard Schema 校验抽象。

```sh
pnpm add @geektr.cloud/acrux-core
```

这是 **source-only** 包：入口直接指向 TypeScript 源码，消费者需要能够编译 TypeScript 的 bundler。Vue 与 VueUse 等运行时依赖通过 peer dependencies 提供。

```ts
import { useAsyncState, useCachedCollection, useValidation } from "@geektr.cloud/acrux-core";
```

完整说明见 [Acrux 文档](https://acrux.geektr.cloud/packages/core)与[仓库](https://github.com/geektr-cloud/acrux)。
