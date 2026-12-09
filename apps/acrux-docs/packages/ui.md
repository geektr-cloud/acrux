# Acrux UI 源码与 Registry

本参考面向需要查找 Acrux UI 公共导入路径和组件边界的 Vue 开发者。你可以在这里选择应用组件组或基础原语，并跳转到每个组件的完整契约。本页不展开安装步骤；registry 安装和宿主配置见[安装指南](/packages/registry)。

`packages/acrux-ui` 是唯一内部源码与 workspace 模块，所有 Vue SFC 都通过 shadcn-vue registry 分发。五组应用组件位于基础原语与业务视图之间，提供紧凑布局、可访问交互，以及加载、错误和空态等应用模式；独立 `auth` item 分发认证 UI，不属于五组。

## 公共导入路径

安装 registry item 后，从下表列出的本地 barrel 导入：

| 入口                            | 内容                              |
| ------------------------------- | --------------------------------- |
| `@/components/acrux-ui/base`    | 跨组行为原语与附属动作。          |
| `@/components/acrux-ui/display` | 数据呈现与异步视图边界。          |
| `@/components/acrux-ui/fields`  | 受控值编辑与选择。                |
| `@/components/acrux-ui/page`    | 页面布局与状态外壳。              |
| `@/components/acrux-ui/actions` | 确认、删除、模态表单与多步流程。  |
| `@/components/acrux-ui/auth`    | 登录与 OpenPGP 签名引导 UI。      |
| `@/components/ui/<primitive>`   | 指定 shadcn-vue 基础原语 family。 |

优先从具体组或 primitive 入口导入。以下示例展示公共入口形式：

```ts
import { Text } from "@/components/acrux-ui/base";
import { CodeBlock, defineAsyncView, registerCodeLanguage } from "@/components/acrux-ui/display";
import { Select } from "@/components/acrux-ui/fields";
import { PageEntry } from "@/components/acrux-ui/page";
import { RemovalBtn } from "@/components/acrux-ui/actions";
import { AuthLogin } from "@/components/acrux-ui/auth";
import { Button } from "@/components/ui/button";
```

`@/components/ui/<primitive>` 指向各 primitive 目录的 `index.ts`，不是单个 SFC 的通配导出。只有显式 barrel 暴露的名称才属于公共 API。

## 应用组件组

以下清单按职责列出公共组件和流程 helper。每个组件链接都指向实际运行的组件展示与公共契约。

### Base

- 图标与排版：[Icon](/components/base/icon)、[IconBtn](/components/base/icon-btn)、[Text](/components/base/text)。
- 附属动作：[CopyBtn](/components/base/copy-btn)、[DownloadBtn](/components/base/download-btn)。
- 空值与异步：[EmptyValue](/components/base/empty-value)、`createAsyncLoaderRetry`。

`createAsyncLoaderRetry` 是 `defineAsyncView` 的底层重试机制。需要自定义异步边界时使用它；一般动态视图优先使用 `defineAsyncView`。

### Display

- 结构化数据：[DataView](/components/display/data-view)、[DataItem](/components/display/data-item)、[Card](/components/display/card)。
- 文本与标识：[CopyTag](/components/display/copy-tag)、[Link](/components/display/link)、[Route](/components/display/route)、[MultiLine](/components/display/multi-line)、[DateFormatter](/components/display/date-formatter)。
- 凭据与编码：[Pem](/components/display/pem)、[QrBtn](/components/display/qr-btn)、[Token](/components/display/token)、[UUID](/components/display/uuid)。
- 内容与状态：[CodeBlock](/components/display/code-block)、[Disclosure](/components/display/disclosure)、[Notice](/components/display/notice)、[AsyncError](/components/display/async-error)。
- 异步流程：[defineAsyncView](/components/display/async-view)、`registerCodeLanguage`。

`registerCodeLanguage` 为 CodeBlock 注册下游语法 loader 和可选别名，不暴露 highlighter 实例。

### Fields

- 选项：[ChoiceGroup](/components/fields/choice-group)、[ChoiceItem](/components/fields/choice-item)、[Select](/components/fields/select)。
- 文本：[MultiLineInput](/components/fields/multi-line-input)、[TextArea](/components/fields/text-area)。
- 实体：[EntitySelect](/components/fields/entity-select)。

### Page

- 页面外壳：[PageEntry](/components/page/page-entry)、[PageDetail](/components/page/page-detail)。
- 导航：[BackBtn](/components/page/back-btn)。

### Actions

- 表单：[FormShell](/components/actions/form-shell)、[useFormModel](/components/actions/form-model)。
- 确认与删除：[RemovalBtn](/components/actions/removal-btn)、[ConfirmPopover](/components/actions/confirm-popover)、`useConfirmPopover`。
- 多步流程：[Stepper](/components/actions/stepper)、`createStepperState`。

## 公共流程类型

除组件外，组 barrel 还导出与流程 helper 配合使用的类型：

- `display`：`AsyncViewLoader`、`AsyncViewOptions`、`CodeLanguageLoader`。
- `actions`：`ConfirmAction`、`ConfirmPopoverOptions`、`FormModelComponent`、`FormModelEmits`、`FormModelLoader`、`FormModelProps`、`UseFormModelOptions`、`StepperItem`、`StepperSlotProps`、`StepperState`。

这些类型描述异步 loader、模态表单契约、确认上下文和 Stepper 状态。具体函数参数与组件事件见对应参考页。

基础 primitive 入口还导出以下样式与 props 类型：

- `alert`：`AlertVariants`。
- `badge`：`BadgeVariants`。
- `button`：`ButtonVariants`。
- `empty`：`EmptyMediaVariants`。
- `field`：`FieldVariants`。
- `input-group`：`InputGroupVariants`、`InputGroupButtonVariants`、`InputGroupButtonProps`。

## 设计与主题契约

Acrux UI 使用语义 token、方角和单一紧凑密度，不提供多套密度或圆角主题。宿主负责字体、dark/light 策略和全局 CSS。

组件使用 `background`、`foreground`、`card`、`popover`、`primary`、`secondary`、`muted`、`accent`、`border`、`input`、`ring` 等 shadcn token，以及各自的 foreground 变体。`Notice` 还依赖 `info`、`success`、`warning`、`destructive`。安装指南列出完整配置责任。

两项颜色例外服务于具体功能：

- 二维码保留固定白色 quiet zone，确保扫描对比度。
- CodeBlock 使用 Shiki 的 dark/light 语法调色板；代码原文在高亮不可用时仍可复制和下载。

组件不绑定 Web Font，也不提供全局主题切换。完整设计规范见 [`docs/acrux-ui.md`](https://github.com/geektr-cloud/acrux/blob/main/docs/acrux-ui.md)。

## 公共与内部边界

组 barrel 显式导出的组件、函数和类型构成公共 API。以下文件属于内部实现，不应从消费方直接导入：

- `QrModal.vue` 与 `qr.ts` 由 QrBtn 懒加载。
- `ValueDisplay.vue` 统一 Pem、Token、UUID 的变体与动作布局，但不是独立公共入口。
- `PageState.vue` 与 `pageState.ts` 统一页面四态，但没有独立公共入口。
- `FieldError.vue` 与 `fieldAccessibility.ts` 是 Fields 的内部共享实现。
- `form.ts`、`stepper.ts` 和 `utils.ts` 中的名称只有经 Actions barrel 显式导出后才可消费。
- `pem.ts`、`code-highlight.ts`、`useHighlightedCode.ts` 和 `code-languages.ts` 是 Display 的实现文件；公共高亮扩展入口只有 `registerCodeLanguage`。
- `base/async.ts` 的实现通过 `createAsyncLoaderRetry` 暴露，不代表整个文件都是独立入口。

内部 helper 没有兼容承诺。需要稳定能力时，应使用公共 barrel 已暴露的入口，而不是依赖相对文件路径。

## Registry 同源关系

registry 的 `base`、`display`、`fields`、`page`、`actions` 与五个应用组件组一一对应，独立 `auth` item 对应认证 UI。`packages/acrux-ui/src/components/acrux-ui/**` 和相邻的 `src/components/ui/**` 是唯一权威源；`packages/acrux-ui/registries/acrux-ui.json` 声明每个 item 的文件、npm 依赖和 registry 依赖。

`auth` item 只包含认证 Vue SFC 与 UI 辅助源码，不携带后端实现。认证协议、session、Passkey/OpenPGP、浏览器 transport/helper 和共享类型由 npm 模块 `@geektr.cloud/acrux-auth` 提供。

`acrux-docs` 是 registry host。构建时先检查组件库存，再生成 JSON 到 `public/r/acrux-ui/v0/`，最后构建 VitePress 站点。生产端点采用以下形式：

```text
https://acrux.geektr.cloud/r/acrux-ui/v0/{name}.json
```

`{name}` 是 shadcn-vue 配置使用的 item 占位符，取值为 `base`、`display`、`fields`、`page`、`actions` 或 `auth`。

### Registry 依赖清单

manifest 为六个 item 声明了以下直接依赖。安装时由 shadcn-vue 写入消费端；组件运行时不会从 registry 拉取源码：

- `base`：npm 依赖为 `cn`、`reka-ui`、`class-variance-authority`、`@lucide/vue`；registry 依赖为 `button`。
- `display`：npm 依赖为 `cn`、`date-fns`、`qrcode`、`@types/qrcode`、`vue-final-modal`、`vue-router`、`@lucide/vue`、`@vueuse/core`、`reka-ui`、`shiki`；registry 依赖为 `@acrux/base`、`alert`、`badge`、`button`、`card`、`collapsible`、`separator`、`spinner`。
- `fields`：npm 依赖为 `cn`、`reka-ui`、`@geektr.cloud/acrux-core@^0.4.0`、`@lucide/vue`；registry 依赖为 `@acrux/base`、`badge`、`button`、`input`、`popover`、`select`、`skeleton`、`textarea`。
- `page`：npm 依赖为 `cn`、`vue-router`、`@lucide/vue`；registry 依赖为 `@acrux/base`、`button`、`empty`、`skeleton`。
- `actions`：npm 依赖为 `cn`、`reka-ui`、`@geektr.cloud/acrux-core@^0.4.0`、`vue-final-modal`、`@lucide/vue`；registry 依赖为 `@acrux/base`、`@acrux/display`、`button`、`card`、`field`、`popover`、`spinner`。
- `auth`：npm 依赖为 `@geektr.cloud/acrux-auth@^0.4.0`；registry 依赖为 `@acrux/base`、`@acrux/display`、`@acrux/fields`、`@acrux/actions`、`button`、`card`、`input`、`label`、`textarea`。

Fields 与 Actions 的 `@geektr.cloud/acrux-core`、Auth 的 `@geektr.cloud/acrux-auth` 必须从 npm 解析。所有 `@geektr.cloud/*` 依赖都在 manifest 中携带对应 minor range，例如 `^0.4.0`；registry manifest 不使用 `workspace:` 或 `file:` 依赖。

## 下一步

要安装依赖并配置 Tailwind、router 和 modal，参见[安装 Acrux UI](/packages/registry)。要核对某个组件的 props、事件、插槽和状态，打开[组件参考](/components/)。
