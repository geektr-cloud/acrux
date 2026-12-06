# UI Registry

shadcn-vue 组件 registry，以**源码分发**方式跨 app 复用 acrux-ui 组件。消费端落地后仍可改源码。

> **文档状态**：本文描述已迁移到 v0 的当前源码与 manifest。组件层的目标规范见 [`docs/acrux-ui.md`](https://github.com/geektr-cloud/acrux/blob/main/docs/acrux-ui.md)；安装行为以当前源码与 manifest 为准，规范用于后续审计。

## 源与构建

唯一权威源是 public source-only npm 包 `@geektr.cloud/acrux-ui`：应用组件在 `packages/acrux-ui/src/components/acrux-ui/**`，基础原语在相邻的 `packages/acrux-ui/src/components/ui/**`，按 `base` / `display` / `fields` / `page` / `actions` 五组组织。清单是 `packages/acrux-ui/registries/acrux-ui.json`。kitchen-sink 通过 workspace 依赖真实使用同一个包并继续 dogfood，不再保存组件副本。

workspace 消费方可从 `@geektr.cloud/acrux-ui/<group>` 导入组 barrel，从 `@geektr.cloud/acrux-ui/ui/<primitive>` 导入基础原语；包根也 re-export 五组。外部消费方仍通过下方 registry 安装可编辑源码，两种分发不产生第二份权威源。

本站（acrux-docs）是 registry 的**宿主**。构建由 npm script 完成（不在 `.vitepress/config.ts` 里特殊处理）：`pnpm --filter acrux-docs build` 先跑 `registry:build`（委托 `@geektr.cloud/acrux-ui` 的 `shadcn-vue build -c . -o ../../apps/acrux-docs/public/r/acrux-ui/v0 registries/acrux-ui.json`，cwd=packages/acrux-ui），把产物落进本站静态目录 `public/r/acrux-ui/v0/`，再跑 `vitepress build`——VitePress 原样把 `public/` 拷进产物，于是同域托管在 `/r/acrux-ui/v0/*`。

包内跨组与跨层引用使用相对路径。registry 消费方必须保持标准的 `src/components/acrux-ui/<group>/` 与兄弟 `src/components/ui/<primitive>/` 物理布局；manifest 的 `registryDependencies` 会安装这些兄弟树，不能省略。

## Registry 端点

本站同域托管 registry JSON（版本 `v0`）：

```
https://acrux.geektr.cloud/r/acrux-ui/v0/{name}.json
```

## 安装

在消费端 `components.json` 配置命名空间：

```jsonc
{
  "style": "reka-lyra",
  "iconLibrary": "lucide",
  "registries": {
    "@acrux": "https://acrux.geektr.cloud/r/acrux-ui/v0/{name}.json",
  },
}
```

然后按组安装：

```bash
pnpx shadcn-vue add @acrux/base
pnpx shadcn-vue add @acrux/display
pnpx shadcn-vue add @acrux/fields
pnpx shadcn-vue add @acrux/page
pnpx shadcn-vue add @acrux/actions
```

一组一个 item，安装某组会得到该组完整源码。跨组 `@acrux/*` 依赖与基础 shadcn 组件由 manifest 的 `registryDependencies` 自动解析，分别落到消费端的 `@/components/acrux-ui` 与 `@/components/ui` 标准兄弟目录。

## 依赖

以下是当前 manifest 声明的直接依赖。安装时由 shadcn-vue 写入消费端，源码不会在运行时从 registry 拉取。

- `base`：npm `cn`、`reka-ui`、`class-variance-authority`、`@lucide/vue`；registry `button`、`separator`。
- `display`：npm `cn`、`date-fns`、`qrcode`、`@types/qrcode`、`vue-final-modal`、`vue-router`、`@lucide/vue`、`@vueuse/core`、`reka-ui`、`shiki`；registry `@acrux/base`、`alert`、`badge`、`button`、`card`、`collapsible`、`spinner`。
- `fields`：npm `cn`、`reka-ui`、`@geektr.cloud/acrux-core`、`@lucide/vue`；registry `@acrux/base`、`badge`、`button`、`input`、`popover`、`select`、`skeleton`、`textarea`。
- `page`：npm `cn`、`vue-router`、`@lucide/vue`；registry `@acrux/base`、`button`、`empty`、`skeleton`。
- `actions`：npm `cn`、`reka-ui`、`@geektr.cloud/acrux-core`、`vue-final-modal`、`@lucide/vue`；registry `@acrux/base`、`@acrux/display`、`button`、`card`、`field`、`popover`、`spinner`。

`fields` 与 `actions` 声明的 `@geektr.cloud/acrux-core` 是 npm 依赖，公开的干净消费端必须能从 npm 解析并安装该包。不要在 registry 中伪造版本，或改用 `workspace:` / `file:` 依赖。

## 主题与字体责任

- Registry 不携带 `cssVars`、字体文件或全局 CSS，不覆盖应用的 `:root` / `.dark`。
- 应用负责提供语义 token：`background`、`foreground`、`muted`、`border`、`primary`、`info`、`success`、`warning`、`destructive` 等；组件按这些 token 取色。`Notice` 四种 tone 依赖后四个状态 token，宿主需同时提供明暗值及对应的 `--color-*` Tailwind 映射。
- 应用负责字体、明暗策略与 Tailwind 扫描。直接消费 workspace 源码时，在宿主 CSS 中用 `@source` 纳入 `packages/acrux-ui/src`。
- 使用路由组件时由宿主注册 vue-router；使用模态组件时由宿主注册 vue-final-modal 并引入 `vue-final-modal/style.css`。
- registry 不绑定 Web Font，组件本身不提供主题切换。
- 完整规则见目标规范第 4 节与第 16 节：[`docs/acrux-ui.md`](https://github.com/geektr-cloud/acrux/blob/main/docs/acrux-ui.md)。
- 二维码 quiet zone 的固定白底是颜色规则的显式功能例外，见规范 9.5；代码语法 token 的 Shiki 明暗调色板是另一项功能例外，见规范 9.7。

## 五组与当前组件

以下为当前源码的实际归属，不含未导出的内部文件。

### base

跨组小型行为原语。

- `Icon` — lucide 图标适配与尺寸，默认按装饰图标处理，提供 `aria-label` / `aria-labelledby` 时升级为有语义的图片。
- `IconBtn` — 单图标按钮（Button + Icon 组合），可用 `icon` prop 或默认插槽提供图标。
- `CopyBtn` — 图标复制按钮，复制成功切到 `Check` 并带辅助技术可读状态。
- `DownloadBtn` — 文本 Blob 下载，支持 MIME、文件名、禁用与可覆盖的无障碍名称。
- `VSeparator` — 竖分隔，包装基础 `separator`。
- `EmptyValue` — 普通空值的统一 `—` 占位，不可选中且光标显示 `not-allowed`。
- `Text` — 单一动态原生根的紧凑语义排版；完整变体为 `h1` / `h2` / `h3` / `h4` / `section` / `subsection` / `body` / `lead` / `large` / `small` / `muted` / `blockquote` / `list` / `inlineCode`，默认 `body` / `p`，`as` 可覆盖标签。`section` 默认 `h2`、使用 14px medium，负责卡片/区块标题；`subsection` 默认 `h3`、使用 12px medium，负责子区块/小型标题；更低一级的 14px 区块标题用 `section as="h3"`。既有 `h1`–`h4` 保持 24 / 20 / 18 / 16px semibold；正文与 muted 为 `text-xs leading-relaxed`，inline code 方角并使用 `bg-muted font-mono`，list 保留 `ul` / `li` 语义；不依赖 typography 插件。
- `createAsyncLoaderRetry` — 为 `defineAsyncComponent` 提供错误后的 loader 重试与局部边界重建，配合 `AsyncError` 使用。

### display

数据展示及复制、展开、下载、二维码等附属动作。该组不是严格只读。

- `DataView` / `DataItem` — 定义列表容器与条目。
- `Card` — 带可选标题、描述、actions 的紧凑 `article` 内容卡片。
- `CopyTag` — 可点击复制的标签 / Badge。
- `Link` — 外链展示与复制。
- `Route` — 路由链接展示。
- `MultiLine` — 多行文本。
- `DateFormatter` — 日期、时间与相对时间。
- `Pem` — PEM 指纹、展开，以及可选的复制 / 下载。
- `QrBtn` — 二维码按钮，内部懒加载 `QrModal`；白底规则见规范 9.5。动态模态或打开失败会显示可访问错误，可重试。
- `Token` — 掩码 token、复制与可选轮换。
- `UUID` — UUID 截短与复制。
- `CodeBlock` — 只读代码块，可选复制、下载、折叠、换行与最大高度；指定 `language` 时懒加载 Shiki 高亮，内置 bash/json/yaml/markdown，失败或超过长度阈值时保留纯文本。
- `registerCodeLanguage` — 注册下游动态 grammar loader 与可选别名；不需要修改组件副本，也不会公开 highlighter 实例。
- `Disclosure` — 基于 Collapsible 的折叠内容，支持受控展开状态。
- `Notice` — 基于 `ui/alert` 的状态提示，`info` / `success` / `warning` / `error` 四 tone；`filled` 默认 `false`，需要轻微区块强调时可开启对应状态色的 `/1` 淡背景。
- `AsyncError` — 基于 error `Notice` 的异步错误与重试按钮，保留具体 loader 给调用方。
- `defineAsyncView` — 动态视图的 loading / error / retry 边界，复用 `createAsyncLoaderRetry`，重试只重跑 loader。

`CopyBtn` 与 `VSeparator` 已移到 `base`，display 内部从兄弟 barrel `../base` 导入，不再属于本组文件。

### fields

受控值编辑与选择。

- `ChoiceGroup` / `ChoiceItem` — 原生 radio / checkbox 可见单选与多选，支持组/项禁用、关联 label、自定义 slot 与非颜色选中指示。
- `MultiLineInput` — 字符串数组多行输入。
- `JsonTextArea` — JSON 文本域与合法性标记。
- `EntitySelect` — 实体多选 Popover；`cleanupEnabled` 控制是否显示 stale 清理入口。
- `Select` — 单选下拉，支持清除与加载态。

### page

布局及 loading / error / empty / content 外壳。

- `PageEntry` — 列表页外壳，`title` 必填；`items: []` 触发空态，`items: null` / `undefined` 不视为空。
- `PageDetail` — 详情页外壳，`title` 必填；`empty?: boolean` 只作状态开关；`backTo` / `backLabel` 透传给 `BackButton`。
- `BackButton` — 返回按钮。

### actions

确认、删除与模态表单等多步流程。

- `FormShell` — 原生表单外壳，统一字段分组、标题、保存失败 Notice、保存 / 取消底栏与 `w-full max-w-md` 自适应宽度；校验或保存失败不关闭，成功与取消都 emit `close`。
- `RemovalButton` — 删除确认按钮，`message` 必填，成功后 emit `removed`。
- `ConfirmPopover` / `useConfirmPopover` — 行内锚定确认。
- `useFormModel` — 接收异步表单 loader（`() => import("./XxxEditor.vue")`），返回 create / update；表单通过 `close` 事件交回关闭意图，模态不自行导航；可选 `onClosed` 在模态关闭后回调；异步 loading / error / retry 文案可覆盖。
- `Stepper` / `createStepperState` — 有门禁的单面板分步流程；保留已解锁阶段返回、折叠摘要、原生 heading / button 语义与标题聚焦，调用方只提供当前步骤内容。

## 关键公共 API

- `IconBtn`：`icon?: Component` 直接传图标组件；不传时用默认插槽。`as` / `asChild` 只做渲染委托。
- `Text`：`variant` 默认 `body`；`section` / `subsection` 默认标签分别为 `h2` / `h3`；`as` 完整覆盖变体默认标签；默认 slot 提供内容。调用方 class 在变体之后合并，attrs 保留到同一个原生根。
- `CodeBlock`：`value` / `language` / `label` / `copy` / `download` / `downloadFilename` / `downloadShowFilename` / `collapsible` / `defaultExpanded` / `wrap` / `maxHeight` / `maxHighlightLength` / `copyLabel` / `downloadLabel` / `expandLabel` / `collapseLabel`；折叠时默认收起，`defaultExpanded` 只作初始值、之后由用户交互维护状态；空值展开仍有有效 `aria-controls` 目标且不显示复制按钮，`pre` 可聚焦滚动。高亮阈值默认 `262144` 个字符，超限只关闭高亮；`registerCodeLanguage(name, loader, aliases?)` 注册额外语言。
- `Disclosure`：`summary: string` 必填，`v-model:open: boolean` 默认 `false`，默认 slot 为内容；`class` 与 attrs 落到 Collapsible Root，不增加标题或动画配置矩阵。
- `Notice`：`tone` / `filled` / `title` / `role`，slots `default` / `actions`；`filled` 默认 `false`（透明背景），`true` 使用对应状态色的 `/1` 淡背景；`error` 默认 `role="alert"`，其余默认 `role="status"`；actions 走文档流网格行，窄容器不覆盖正文。
- `AsyncError`：`error?: unknown` / `title?: string` / `retryLabel?: string`，emits `retry`；默认显示“加载失败”与“重试”，错误详情作为正文。
- `defineAsyncView`：接收 `() => import("./View.vue")` 形式的 loader，以及可选 `loadingText` / `errorText` / `retryLabel`；返回保留调用方 attrs 与 slots 的动态组件，重试不刷新宿主页面。
- `PageEntry`：emits `create`、`retry`；slots `actions`、`skeleton`、`error`、`empty`、默认内容。标题、描述与各状态文案均可通过 props 覆盖。
- `PageDetail`：emits `retry`；slots `actions`、`skeleton`、`error`、`empty`、默认内容。`title` 必填，`empty` 控制空态；`backTo` / `backLabel` 传内部 `BackButton`。
- `FormShell`：`title` / `status` / `submit` 必填，`validate` 可选；默认 slot 放字段，emits 只有 `close`。文案 props 为 `saveLabel` / `savingLabel` / `cancelLabel` / `errorTitle` / `unknownErrorText`；原生 submit 依次执行校验、提交和 `status.error` 检查，pending / loading 禁止重复操作。
- `RemovalButton`：`message: string` 必填，`ctx: Removal<T>` 直接接 `useRemoval` 元组；成功后 emit `removed`，返回与刷新由调用方决定。
- `useFormModel`：第一个参数是异步表单 loader，而非已加载组件；返回 `create` / `update`，表单通过 `close` 事件关闭；可选 `onClosed` 在关闭后回调，供调用方刷新数据。`loadingText` / `errorText` / `retryLabel` 覆盖异步状态文案；重试只重跑 loader 与异步边界。
- `Stepper`：`items` 为 `{ id, title, summary?, disabled? }[]`，`v-model` 为 `{ current, furthest }`；默认 slot 接收 `{ item, continue }`。`createStepperState(initialStep)` 用于初始化及输入失效后的状态重建，组件不推断业务失效；未来步骤和 `disabled` 项不可打开，已解锁步骤可返回，非活动 panel 不挂载。

## 公共与内部边界

- 只从组 barrel 导入；barrel 显式导出的才是公共 API。
- `QrModal` 是 `display` 内部组件，由 `QrBtn` 懒加载，不从 barrel 导出。
- `pem.ts` 是 `Pem` 的内部纯函数实现，`code-highlight.ts` / `useHighlightedCode.ts` 是 CodeBlock 的内部实现；公共高亮扩展入口只有 `registerCodeLanguage`。
- 内部 helper 没有兼容承诺；需要稳定能力时再显式导出。
