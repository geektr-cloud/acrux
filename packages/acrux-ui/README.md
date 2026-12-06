# @geektr.cloud/acrux-ui

Acrux 的 Vue 应用组件层与 shadcn 基础原语，提供 `base`、`display`、`fields`、`page`、`actions` 五组入口。

```sh
pnpm add @geektr.cloud/acrux-ui
```

这是 **source-only** 包：消费者需要能够编译 TypeScript 与 Vue SFC 的 bundler，并提供 Tailwind 主题及源码扫描配置。

```ts
import { PageEntry } from "@geektr.cloud/acrux-ui/page";
import { CodeBlock, registerCodeLanguage } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

registerCodeLanguage("python", () => import("shiki/langs/python.mjs"), ["py"]);
```

`CodeBlock` 默认纯文本；`language` 启用懒加载高亮，`maxHighlightLength` 控制高亮输入阈值。

也可以通过 shadcn-vue registry 安装可编辑源码；registry namespace 仍为 `@acrux`，与 npm scope 不同：

```sh
pnpx shadcn-vue add @acrux/page
```

完整说明见 [registry 文档](https://acrux.geektr.cloud/packages/registry)与[仓库](https://github.com/geektr-cloud/acrux)。
