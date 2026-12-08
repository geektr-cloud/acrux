# 安装 Acrux UI

本指南面向准备在自己的 Vue 项目中使用 Acrux UI 的开发者。完成后，你可以选择 npm 或 registry 分发方式，安装组件，配置 Tailwind 与应用运行时，并验证类型检查和生产构建。本页不逐项解释组件 props；公共入口见 [Acrux UI 包参考](/packages/ui)，具体契约见[组件参考](/components/)。

## 准备工作

开始之前，确认项目满足以下条件：

- Node.js 版本为 `^22.12.0`、`^24.0.0` 或 `>=26.0.0`。
- 已安装 pnpm。
- 项目使用 Vue `^3.5.46`、Vite 和 TypeScript，能够编译 Vue SFC。
- 项目使用 Tailwind CSS 4，并能扫描需要编译的组件源码。
- 使用 registry 时，项目已经通过 shadcn-vue 初始化，并具有完整的 `components.json`。

本文的 registry 行为按 shadcn-vue `2.9.0` 验证。如果 TypeScript 对显式 `.ts` import 报错，在 `noEmit` 类型检查配置中启用 `allowImportingTsExtensions`。

## 1. 选择分发方式

下表比较两种安装方式：

| 需求                                         | 选择                                           | 升级方式                         |
| -------------------------------------------- | ---------------------------------------------- | -------------------------------- |
| 使用版本化依赖，不在自己的仓库维护组件副本。 | npm 包 `@geektr.cloud/acrux-ui`                | 升级包版本并重新构建。           |
| 把组件作为可编辑源码放进自己的仓库。         | shadcn-vue registry 的 `@acrux/base` 等组 item | 重新安装对应组，并合并本地修改。 |

`@geektr.cloud` 是 npm scope，`@acrux` 只是 registry namespace。registry 不分发 `@geektr.cloud/acrux-auth`，也不提供认证协议实现。

## 2. 安装组件

如果采用版本化依赖，使用 npm 路径；如果需要可编辑副本，使用 registry 路径。两条路径择一执行。

### 安装 npm 包

在项目根目录安装 UI 包及其应用级 peer dependencies：

```bash
pnpm add @geektr.cloud/acrux-ui vue-router vue-final-modal
```

如果项目尚未安装 shadcn-vue 的 Tailwind 样式和动画工具，运行以下命令：

```bash
pnpm add -D shadcn-vue tw-animate-css
```

npm 包由宿主构建工具直接编译 TypeScript 与 Vue SFC。不要为包创建 `dist`，也不要把 import 改成 registry 的 `@/components` 路径。

从组 barrel 或 primitive 入口导入组件：

```ts
import { Notice } from "@geektr.cloud/acrux-ui/display";
import { PageEntry } from "@geektr.cloud/acrux-ui/page";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
```

### 安装 registry 源码

#### 配置命名空间

把以下字段合并到现有 `components.json`。保留初始化为 `tailwind` 和 `aliases` 生成的必填字段，并继续使用宿主自己的 CSS 路径：

```jsonc
{
  "style": "reka-lyra",
  "iconLibrary": "lucide",
  "registries": {
    "@acrux": "https://acrux.geektr.cloud/r/acrux-ui/v0/{name}.json",
  },
}
```

不要添加 `font` 字段；shadcn-vue 会在后续 `add` 时重复注入 Google Fonts import。URL 中的 `{name}` 是 registry item 占位符，不要替换为固定组名。

#### 安装组件组

安装所需的一个组，例如 Page：

```bash
pnpx shadcn-vue add @acrux/page
```

如果需要全部五组，运行以下命令：

```bash
pnpx shadcn-vue add \
  @acrux/base \
  @acrux/display \
  @acrux/fields \
  @acrux/page \
  @acrux/actions
```

一次安装得到一个组的完整源码。manifest 声明的跨组 `@acrux/*` 依赖和基础 shadcn 组件会一并解析，npm 依赖由 shadcn-vue 写入项目。

安装结果采用标准兄弟目录。例如，Page 与 Button 分别位于：

```text
src/components/acrux-ui/page/
src/components/ui/button/
```

保持 `src/components/acrux-ui/` 与 `src/components/ui/` 的相对布局。包内跨组引用和基础原语引用使用相对路径，不要改写成宿主 alias，也不要省略 registry dependencies。

安装后从本地源码导入：

```ts
import { PageEntry } from "@/components/acrux-ui/page";
import { Button } from "@/components/ui/button";
```

## 3. 配置 Tailwind 与主题

### 引入样式和源码扫描

在宿主 Tailwind 入口 CSS 中保留以下 import 和 dark variant：

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn-vue/tailwind.css";

@custom-variant dark (&:is(.dark *));
```

使用 npm 包时，把包源码加入扫描。以下路径假设 CSS 文件为 `src/assets/main.css`：

```css
@source "../../node_modules/@geektr.cloud/acrux-ui/src";
```

使用 registry 时，改为扫描项目中的组件副本：

```css
@source "../components/acrux-ui";
@source "../components/ui";
```

如果宿主 CSS 位于其他目录，按实际相对位置调整 `@source`。不要同时扫描不需要的 npm 包和 registry 副本。

### 提供语义 token

registry 不携带 `cssVars`、字体文件或全局 CSS，npm 包也不会覆盖应用的 `:root` 和 `.dark`。宿主需要提供明暗主题值及对应的 Tailwind `--color-*` 映射。

除 shadcn 常用的 `background`、`foreground`、`card`、`popover`、`primary`、`secondary`、`muted`、`accent`、`border`、`input` 和 `ring` 外，还要提供 `info`、`success`、`warning` 和 `destructive`。为需要配色的区域提供对应的 `*-foreground` token。组件只引用语义 token，不拥有具体色阶。

完整的已验证主题示例见 [`apps/kitchen-sink/src/assets/main.css`](https://github.com/geektr-cloud/acrux/blob/main/apps/kitchen-sink/src/assets/main.css)。字体由宿主选择，组件不绑定 Web Font。

## 4. 注册 router 与 modal

按实际使用的组件注册运行时：

| 组件                             | 应用需要提供的运行时                   |
| -------------------------------- | -------------------------------------- |
| `Route`、`BackBtn`、`PageDetail` | 注册 vue-router。                      |
| `QrBtn`、`useFormModel`          | 注册 vue-final-modal，并引入对应样式。 |

同时采用两类组件时，应用入口可按以下方式配置：

```ts
import "./assets/main.css";
import "vue-final-modal/style.css";

import { createApp } from "vue";
import { createVfm } from "vue-final-modal";
import App from "./App.vue";
import router from "./router";

const app = createApp(App);

app.use(router);
app.use(createVfm());
app.mount("#app");
```

`./router` 是应用自己的 vue-router 配置。只使用不依赖路由或模态的组件时，不必注册对应插件。

## 5. 验证安装

在浏览器中渲染一个已安装组件，检查内容、图标、颜色和交互。随后运行项目已有的类型检查与生产构建。常见的脚本命令如下：

```bash
pnpm type-check
pnpm build
```

两个命令都应以退出码 `0` 完成。若项目使用不同的脚本名，运行对应脚本。

根据错误症状检查以下配置：

| 症状                           | 检查项                                                        |
| ------------------------------ | ------------------------------------------------------------- |
| 无法处理 `.ts` 或 `.vue`       | source-only 构建链、Vue 插件和 `allowImportingTsExtensions`。 |
| 样式或动画缺失                 | CSS import、`@source`、语义 token 和 `--color-*` 映射。       |
| registry 相对 import 失败      | 兄弟目录、registry dependencies 和被改写的相对路径。          |
| Fields 或 Actions 类型解析失败 | 已从 npm 安装 `@geektr.cloud/acrux-core`。                    |
| 模态或路由异常                 | 应用插件注册和 `vue-final-modal/style.css`。                  |

## 升级组件

### 升级 npm 包

安装目标版本并重新运行类型检查与生产构建。例如，升级到最新发布版本：

```bash
pnpm add @geektr.cloud/acrux-ui@latest
```

### 合并 registry 更新

重新安装对应组并人工合并本地修改。例如，更新 Display：

```bash
pnpx shadcn-vue add @acrux/display
```

重新安装可能覆盖或改写已编辑源码，因此先提交或备份本地修改，再逐项审查差异。对基础 shadcn 组件，可以使用只读 diff 辅助核对：

```bash
pnpx shadcn-vue diff button
```

格式差异与行为差异需要人工区分。不要依赖 `add --help` 中列出但尚未实现的 `--dry-run`、`--diff` 或 `--view` 选项。

## 下一步

安装完成后，打开[组件参考](/components/)选择需要的组件，并核对 State Matrix。要查找公共 barrel、流程 helper 或 registry 依赖清单，参见 [Acrux UI 包参考](/packages/ui)。
