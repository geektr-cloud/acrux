# Acrux UI registry source

Acrux 的 Vue 应用组件层、独立认证 UI 与 shadcn 基础原语。此目录是私有 workspace 源码、测试和 registry 构建模块，**不发布 npm 包**。

外部项目通过 shadcn-vue registry 安装可编辑源码：

```sh
pnpx shadcn-vue add @acrux/page
# 需要认证 UI 时：
pnpx shadcn-vue add @acrux/auth
```

应用从本地副本导入：

```ts
import { PageEntry } from "@/components/acrux-ui/page";
import { CodeBlock, registerCodeLanguage } from "@/components/acrux-ui/display";
import { AuthLogin } from "@/components/acrux-ui/auth";
import { Button } from "@/components/ui/button";

registerCodeLanguage("python", () => import("shiki/langs/python.mjs"), ["py"]);
```

`CodeBlock` 默认纯文本；`language` 启用懒加载高亮，`maxHighlightLength` 控制高亮输入阈值。认证协议、session、WebAuthn/OpenPGP、transport/helper 和跨 module 共享类型仍由 npm 的 `@geektr.cloud/acrux-auth` 等非 UI 包提供。

内部 workspace 可以继续从 `@geektr.cloud/acrux-ui/<group>`、`@geektr.cloud/acrux-ui/auth` 和 `@geektr.cloud/acrux-ui/ui/<primitive>` 编译同一份源码，不需要建立第二份副本。

完整安装说明见 [registry 文档](https://acrux.geektr.cloud/packages/registry)与[仓库](https://github.com/geektr-cloud/acrux)。
