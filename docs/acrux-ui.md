# acrux-ui 目标规范

> **状态：目标规范。** 本文是与维护者确认的目标设计，不代表当前源码已经全部符合。后续审计按本文逐项核对；实现状态以源码与 manifest 为准。
>
> 适用范围：`packages/acrux-ui/src/components/{acrux-ui,ui}/**`。公共安装与当前组件清单见 `apps/acrux-docs/packages/registry.md`，方向决策见 `docs/adr/0006-opinionated-acrux-ui.md`，领域术语见 `CONTEXT.md`。

## 1. 定位

acrux-ui 是面向**数据密集型后台与开发工具**的 Vue 应用组件层，有明确的审美与工作流主张。

- 领域无关，但工作流有主张：默认中文，CRUD 页面外壳与紧凑模式可以内置。
- 不追求所有网站通用，不为假设的下游场景增加配置矩阵。
- 设计主体只有 acrux-ui；kitchen-sink 是 dogfood 与验收样本，不是需要迁就的业务方。

优先级从高到低：

1. 信息清晰、可扫描。
2. 操作高效、反馈明确。
3. 密度与一致。
4. 克制、耐久。
5. 装饰。

## 2. 三层职责

- `packages/acrux-ui/src/components/ui/`：shadcn 单控件原语。只提供单个控件的结构、样式与变体，不承载应用流程。
- `packages/acrux-ui/src/components/acrux-ui/`：有默认行为的应用模式层。承载默认布局、交互、加载/错误/空态与可访问性，让页面只处理实体与业务。
- 宿主的 `src/views/`：业务编排层。只处理实体、业务文案、数据来源与页面组合。

约束：

- acrux-ui 不导入 `Memo`、`Type`、`Attachment` 等业务实体，也不依赖宿主 app、store 或 server。
- acrux-ui 只通过基础组件目录的公开 barrel 或公开 variant 使用基础组件，不依赖 `ui/` 内部文件路径。包内使用相对路径（例如从组目录引用 `../../ui/button`），跨组引用兄弟 barrel（例如 `../base`），不依赖宿主的 `@` alias。
- 同一类手写应用模式在真实页面重复出现时，评估收进 acrux-ui；不预先为一次性场景造组件。

## 3. 五组职责

五组保留，一组对应一个 registry item。独立 `auth/` 承载认证 UI，使用单独 item，不计入五组，也不改变根入口的五组语义。

| 组        | 目标职责                                                         | 目标归属示例                                                                                                         |
| --------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `base`    | 跨组使用的小型行为原语。                                         | `Text`、`Icon`、`IconBtn`、`CopyBtn`                                                                                 |
| `display` | 数据呈现，以及复制、展开、下载、二维码等附属动作；不是严格只读。 | `DataView`、`Card`、`CopyTag`、`Link`、`Route`、`Pem`、`Token`、`UUID`、`QrBtn`、`CodeBlock`、`Disclosure`、`Notice` |
| `fields`  | 受控值的编辑与选择。                                             | `ChoiceGroup`、`ChoiceItem`、`MultiLineInput`、`TextArea`、`EntitySelect`、`Select`                                  |
| `page`    | 页面布局，以及 loading / error / empty / content 表达。          | `PageEntry`、`PageDetail`、`BackBtn`                                                                                 |
| `actions` | 确认、删除、模态表单等多步操作流程。                             | `RemovalBtn`、`ConfirmPopover` / `useConfirmPopover`、`useFormModel`                                                 |

目标归属是规范状态，不代表迁移已经完成。未完成前，当前源码归属以 manifest 与实际文件为准。

- `Link` / `Route` 的非 `raw` 形态是 Badge 展示组件，Badge 高度与 Button 尺寸无关；不要把它们当作操作按钮使用。
- 与按钮并列的动作导航统一使用 `Button as-child` 包 `RouterLink`，并显式使用同一 `size` / `variant`，避免一个动作走 Button 尺寸、另一个走 Badge 尺寸。
- 复用审查以删除后复杂度是否重新出现为准，而不是以代码行数为准。`CopyTag` 保留“可复制标签”的公共语义，内部统一委托私有 `ValueDisplay`，不维护第二份 raw/Badge、空态和复制布局。
- `ui/alert` 只提供结构原语；`Notice` 额外提供四种 tone、图标、role 策略、filled 和文档流 actions，二者保留。`fields/Select` 提供泛型 items、异步状态、清除与字段无障碍，`ui/select` 保留自由组合原语，二者不合并。
- 纯固定 props 的 preset 不单独占公共 API。原 `VSeparator` 已删除，调用点直接使用 `ui/separator` 的 `as="span" orientation="vertical" class="mx-1"`；`IconBtn` 等虽薄但统一交互策略的模块仍保留。
- 文档 sidebar 与页首显示路径用 `relatedGroup` 把 primitive 分流到五组应用职责；`group="primitives"` 仍决定技术层、真实路由与单项安装命令。分类元数据不改变内部 workspace 的 `ui/<primitive>` 入口或 registry 依赖，也不要求合并具有不同职责的两层组件。

## 4. 视觉

### 4.1 明暗策略

- kitchen-sink 默认使用暗色。
- acrux-ui **暗色优先，不是 dark-only**。
- 不主动提供主题切换控件。
- 不承诺浅色主题已经验收。

### 4.2 颜色

- 只使用语义 token：`background`、`foreground`、`muted` / `muted-foreground`、`border`、`input`、`ring`、`primary` / `primary-foreground`、`secondary`、`accent`、`info`、`success`、`warning`、`destructive`、`card`、`popover` 等。
- 禁止在组件内写死 `zinc-*`、`red-*`、`cyan-*` 等具体色阶。
- 不引入 cyan 作为品牌色。
- 二维码 quiet zone 的固定白底是颜色规则的显式功能例外，见 9.5。
- 代码语法 token 的 Shiki 明暗调色板是颜色规则的显式功能例外，见 9.7；组件结构、背景与边框仍只使用语义 token。
- 状态不能只靠颜色表达；错误、成功、选中、禁用等必须同时有文字、图标语义、`aria` 或结构差异。
- 输入控件以 `border-input` 和透明/浅 `input` 表面与静态正文区分；按钮使用明确的 variant 表面、hover 和焦点环，不能让原生 reset 把交互边界抹掉。
- `TagsInput` 和复合选择器复用同一输入表面与单线焦点环；MultiLineInput 聚焦时改用轻微 accent 背景与 ring 边框，不叠加厚重高亮框；Switch 的 checked / unchecked 轨道在明暗主题都必须可见。
- Input、Textarea、Select 与 EntitySelect 触发器使用 10px 左内边距；TagsInput 的内嵌文本输入保留 6px，根垂直内边距同样为 6px，避免文字贴着边框或标签，同时维持单一紧凑密度。
- Switch Thumb 自身用 flex 在两个轴居中自定义图标，不用文本裁剪或绝对定位偏移；装饰图标保持 `aria-hidden`。
- 文档预览的 VitePress normalize 与 Tailwind utilities 必须分层，不能在组件类上堆 `!important` 补偿宿主级层叠错误。

### 4.3 形状

- 方角是 acrux-ui 的视觉签名。
- 控件、卡片、popover、Badge / chip、代码块使用方角。
- `Switch`、`Loader` 等功能性圆形控件是例外。
- 不启用闲置的 radius 档位体系；不为“以后可能要用圆角”保留配置。

### 4.4 密度与排版

- 只做单一紧凑密度，不提供 comfortable / compact 矩阵。
- 正文、表格、控件、辅助信息：`text-xs`（12px）。
- 卡片/区块标题、页面描述：`text-sm`（14px）。
- 页面标题：`text-2xl font-semibold`（24px）。
- `IconBtn` 的默认 Icon 随 `icon-xs` / `icon-sm` / `icon` / `icon-lg` 分别使用 12 / 14 / 16 / 20px，不让按钮尺寸与图标视觉重量脱节。
- 控件高度只有 24 / 28 / 32px 三档。acrux 应用 module（含 `@geektr.cloud/acrux-auth` 认证组件与 app-local 组合）只可使用这三档；shadcn 基础原语可能保留额外 `lg` 等尺寸以维持原语契约，但不代表获准在应用 module 中使用。
- 间距以 4px 为步进。
- 页面内容默认 `max-w-5xl`。

`Text` 提供完整的 `h1` / `h2` / `h3` / `h4` / `section` / `subsection` / `body` / `lead` / `large` / `small` / `muted` / `blockquote` / `list` / `inlineCode` 变体，默认 `body`。默认标签依次为 `h1` / `h2` / `h3` / `h4` / `h2` / `h3` / `p` / `p` / `div` / `small` / `p` / `blockquote` / `ul` / `code`；`as` 可完整覆盖标签。组件只渲染一个动态原生根，调用方 attrs 落到该根，调用方 `class` 在变体样式之后合并。

变体取自 shadcn-vue Typography 的语义，但采用 acrux 紧凑尺度：`h1` / `h2` / `h3` / `h4` 保持 `text-2xl` / `text-xl` / `text-lg` / `text-base` 的 semibold 层级，不带 h2 边框、居中或大段落 margin；`section` 使用 `text-sm font-medium tracking-tight`（14px），`subsection` 使用 `text-xs font-medium tracking-tight`（12px），medium 延续现有主要调用点的字重；`body` / `muted` 使用 `text-xs leading-relaxed`；`inlineCode` 必须保持 `rounded-none bg-muted font-mono`；`list` 保留 `ul` 语义及紧凑 `li` 间距。不引入 `@tailwindcss/typography`。

排版 owner 固定为：页面主标题使用 `Text variant="h1"` 的默认 24px 样式；卡片/区块标题使用 `section`；更低一级但仍需 14px 的卡片/区块标题使用 `section as="h3"`，不得误用 12px 的 `subsection`；子区块/小型标题使用 `subsection`；正文与描述分别使用既有正文、`lead` 等变体，不再用调用方字号或字重 class 重建变体。表单组标题仍由 `FieldTitle` / `FieldLegend` 负责；shadcn `CardTitle` 保持基础原语，不改成应用流程 module。

### 4.5 字体

- 组件库不绑定 Web Font，不分发字体文件，也不注入字体 `@import`。
- 应用负责提供字体栈，至少覆盖拉丁与 CJK 回退。

## 5. 依赖与分发边界

应用级依赖允许显式使用：

- `vue-router`
- `vue-final-modal`
- `@geektr.cloud/acrux-core`
- `@vueuse/core`

其他第三方库按需在 manifest 声明，当前包括 `@lucide/vue`、`date-fns`、`qrcode`、`shiki` 等。依赖必须写入 manifest 与公共文档。

约束：

- `base` 保持最轻，不引入页面级依赖。
- `display`、`fields` 避免依赖页面级能力。
- 重模态（二维码、表单）走懒加载。
- 不新增 adapter / headless 抽象层。
- 导航等副作用由调用方明确选择；组件不隐式跳转，不替调用方决定返回目的地。

## 6. 公共 API 与命名

### 6.1 受控值

- 公共 API 使用 `v-model` / `v-model:open`；组件内部优先用 `defineModel`。
- `modelValue` 只表示当前值；校验、loading、error 用独立 props 或 slots，不塞进 `modelValue` 对象。
- 用户意图用 emits，例如 `create`、`retry`、`close`；`onCreate` / `onRetry` 不再作为首选 API。
- 需要 `await` 并显示 loading / error 的注入命令可以是函数 prop，例如 `onRotate?: () => Promise<unknown>`；组件负责 loading / error 呈现，调用方负责命令实现。
- 组合式函数返回的组件与直接使用该组件保持同一语义：props、emits、slots 一致。

### 6.2 命名

- `value`：原始值。
- `label`：展示文本。
- `title`：标题或原生 tooltip。
- `message`：确认文案。
- `icon`：图标。
- `as` / `asChild`：只做渲染委托，不承载业务语义。
- 原生 `aria-*` 直接作为 attr 传入（如 `aria-label`），不再提供 `ariaLabel` 等 camelCase 别名 prop。
- 文件名、barrel 导出名与 `defineOptions({ name })` 必须保持一致或有一处显式映射；不要出现三个互不相干的名字。
- 保留 `IconBtn`、`CopyBtn`、`QrBtn` 等已公开名称；没有收益不改名。

## 7. 样式扩展

- 每个组件必须有明确的样式根（root element）。
- `class` prop 通过 `cn` 与根元素内部 class 合并。
- 单体组件的 `aria-*`、`data-*`、原生事件等 attrs 落在同一个根元素。
- 复合 field（如 `EntitySelect`、`Select`）的 `class` / `data-*` 可落在样式根，但 `aria-label` 等表达控件语义的 attr 必须落在实际可交互元素上；不得为了形式上的“同根”把 aria 放到普通 `div`。
- 关键结构加 `data-slot`，供消费端定位；不为每个内部元素都增加 class prop。
- props 管语义状态（如 `variant`、`size`、`disabled`、`loading`）；`class` 管布局与局部视觉；slot 管内容结构。
- 多根组件必须明确 attrs 的落点，不能依赖 Vue 默认分配。
- `variant` 只保留少量语义选项；不要用多个 boolean 组合出变体爆炸。

## 8. 无障碍

无障碍是 Definition of Done，不满足不得视为完成。

- 图标按钮必须提供 `aria-label`；`title` 只作补充，不替代可访问名称。
- 可点击元素使用原生 `button` / `a`；禁止用 `span` / `p` 模拟；禁止 button 嵌套。
- 模态必须有初始焦点、焦点陷阱、Escape 关闭与关闭后的焦点恢复。
- 状态变化必须可感知：不能只靠颜色，也不能只靠瞬时图标；复制成功等状态要有辅助技术可读的文本，必要时使用 `aria-live`。
- 所有操作都有键盘等价路径。
- 默认可访问名称为简体中文，并可通过 prop 或 slot 覆盖。

无障碍指南的逐项审计在后续步骤进行；本文是要求，不是已合规声明。

## 9. 行为约定

### 9.1 复制

- 复制统一走 `base/CopyBtn`。
- 图标从 `Copy` 切到 `Check` 作为轻反馈；不使用 toast。
- 提供辅助技术可读的状态文本，例如视觉隐藏的 `role="status"`。
- 文本、Badge、Token、UUID 等默认不是按钮；需要复制时在旁边放复制按钮。
- 展示组件只决定传给 `CopyBtn` 的内容，不各自复制 `copied` 状态机或重置逻辑。

### 9.2 空值

- 普通空值统一使用低对比的 `—`，由 `base/EmptyValue` 渲染。
- 空值占位不可选中（`select-none`），光标显示 `cursor-not-allowed`；只影响空值分支，实际文本与业务状态不受影响。
- 未分类、未设置、未关联等业务状态使用文字表达。
- 同一含义只选一种表达：普通空值用 `—`，业务状态用文字；不要在同一含义下混用 `Minus` 图标、空白、“无”、`—`。

### 9.3 标识展示

- `UUID` 显示末尾 `short` 位（默认 12），不默认展示完整 UUID。
- 主键使用 UUIDv7 时，末尾 short 段足以快速区分不同记录；完整值通过复制获取。
- `CopyTag`、`Pem`、`Token`、`UUID` 共享内部 `ValueDisplay` 展示壳，统一 `raw` 与 Badge 变体、空态、复制和扩展动作布局；该壳不从公共 barrel 导出。
- 三者只保留各自领域行为：UUID 截短、Token 掩码与轮换、PEM 指纹与展开，不把下载、展开、轮换组合成通用 boolean props。

### 9.4 敏感值掩码

- `Token` 长度大于 `prefix + suffix` 时保留前后缀，中间掩码。
- 长度小于等于 `prefix + suffix` 时整体掩码；不因保留前后缀而暴露全部内容。

### 9.5 二维码

- quiet zone 固定白底，是第 4.2 节颜色规则的显式功能例外；二维码保持方角，其余区域仍只用语义 token。
- 实现建议：先由 `qrcode` 生成 data URL，再用 `<img>` 呈现，不复制 canvas 绘制逻辑。
- `QrBtn` 在触发按钮旁提供可见 loading status；chunk 加载失败会结束未完成的 modal 打开流程，与 `modal.open()` 拒绝一样以局部 `role="alert"` 显示错误。后续点击重试打开与 loader，不刷新页面；`retryLabel` 可覆盖重试文案。

### 9.6 实体选择

- `Card` 是 display 的紧凑内容卡片，默认 `article` 根，支持 title / description / actions 与默认内容；`DataView` 仍负责键值定义列表。
- `ChoiceGroup` / `ChoiceItem` 用原生 radio / checkbox、显式 label 关联与可见焦点支持少量可见选项；`framed` 独立控制 6px 内边距的背景框，不再由单选/多选决定。单选只靠选中背景与边框表达，多选才显示右上角对勾；选中图标绝对定位且不占内容流，组与单项均可禁用。
- `EntitySelect` 的“全选”把当前筛选结果追加为增量选择，不清除已选中的其他项。
- stale 判断基于未过滤的完整 items，而不是筛选后的可见集合。
- items 为空时显示空态，不渲染空下拉。
- `TextArea` 默认编辑字符串；`codec="json"` 使用内置 JSON codec，也可注入泛型 `{ format, parse }`。只有解析成功才更新 model，无效草稿保留在本地，父级等值 clone 不打乱草稿排版，真正外部更新重新格式化并清除内部 invalid。
- primitive `Textarea` 继续只处理字符串，不承担序列化；fields `TextArea` 统一原纯文本、JSON 与自定义序列化场景，不再提供 SerializedTextArea / JsonTextArea 别名。

### 9.7 代码块、折叠与状态提示

- `CodeBlock` 只读展示文本，复制统一走 `CopyBtn`，文本下载统一走 `DownloadBtn`。默认不加载高亮运行时；可选 `language` 通过动态 import 启用 Shiki，内置 `bash` / `json` / `yaml` / `markdown` 及常见别名，`registerCodeLanguage` 允许消费方注册额外懒加载 grammar，不公开 highlighter 实例或渲染 adapter。
- 高亮是渐进增强：SSR、未知语言、加载或解析失败时保留当前纯文本，源码只按文本插值渲染。`maxHighlightLength` 默认 `262144` 个字符，超过阈值或阈值非正数时只关闭高亮，复制与下载仍使用完整原文。
- 无 `label` 且非折叠模式时，复制动作覆盖在代码右上角，不单独占一行；代码容器保留右侧 padding，避免遮挡换行文本。带 `label` 或折叠动作时保留头部行。
- `CodeBlock` 复制、展开、收起的 accessible name 默认由 `label` 生成；`copyLabel` / `expandLabel` / `collapseLabel` 可分别完整覆盖。折叠时 chevron 与 label 合并为占满左侧可用宽度的原生 button，复制/下载保持独立兄弟操作，避免嵌套按钮。
- `collapsible` 时默认折叠，`defaultExpanded` 只设置初始展开状态，不响应后续 prop 回写；展开状态通过 `aria-expanded` / `aria-controls` 暴露。空值展开时 `aria-controls` 也必须指向实际存在的空值内容，空值不显示复制按钮。
- `pre` / `code` 容器可键盘聚焦滚动；`wrap` 默认开启，长行换行而不是横向溢出，`maxHeight` 控制可视高度。
- `Disclosure` 基于 `Collapsible` Root / Trigger / Content，不伪装原生 `details` / `summary`；`summary: string` 必填，`v-model:open: boolean` 默认 `false`，默认 slot 是内容，attrs 与 `class` 落到 Root。触发器使用方角边框、`text-xs` 与 `focus-visible`，label 旁 chevron 随状态旋转，旋转只在允许动效时启用，键盘交互交给 Collapsible。
- `Notice` 基于 `ui/alert` 默认 variant；`info` / `success` / `warning` / `error` 分别使用 `info` / `success` / `warning` / `destructive` 语义 token。四种 tone 均使用低透明度状态色边框，状态色只落在图标与 title，description 保持 `muted-foreground`；无 title 时仍由不同图标与边框表达状态。`filled?: boolean` 默认 `false`，背景透明；仅在需要轻微区块强调时设 `filled`，使用对应状态色的 `/1` 背景，不恢复 error 特有的重背景。acrux-docs 的 Notice State Matrix 用单个 Switch 对四种 tone 提供 filled dogfood。
- `Notice` 的默认 `role`：`error` 为 `alert`，其余为 `status`，调用方可显式覆盖。
- `Notice` 的 actions 在组件内以文档流网格行展示（不使用 AlertAction 的绝对定位），窄容器下与标题、描述不重叠，多按钮允许换行。
- `AsyncError` 使用轻量局部错误行：destructive 左边框、标题、可选错误详情和 retry，不再硬套完整 Notice；接收 `error` / `title` / `retryLabel` 并 emit `retry`，不接管具体 loader。`defineAsyncView` 的 loading 使用 Spinner + 文案并保留 status。
- `defineAsyncView(loader, options)` 收敛动态视图的 loading / error / retry；`options` 只有 `loadingText` / `errorText` / `retryLabel`，默认文案为中文。内部复用 `createAsyncLoaderRetry`，重试只重跑 loader，不刷新页面或接管调用方布局。
- `useFormModel` 的模态与 FormShell 共用 `max-w-md` 宽度约束，Card 填满内容区，避免简单表单右侧出现大块空白。

## 10. 页面外壳

- `PageEntry` 与 `PageDetail` 共享 loading / error / empty 表达。
- 默认使用中性骨架；表格、网格等由调用方通过 `skeleton` slot 提供与内容匹配的骨架，不固定 4x4。
- `empty` / `error` slot 可替换默认表达。
- 只有提供处理器时才显示重试；loading 时禁止重复刷新或重试。
- `PageEntry` 提供 `actions` slot；`PageDetail` 提供标题与 `actions` 操作区。
- `PageDetail` 的 `title` 必填；`empty?: boolean` 只作状态开关，内容由 `empty` slot 或默认表达提供。
- `PageDetail` 的 `backTo` / `backLabel` 透传给内部 `BackBtn`（对应其 `to` / `label`）；默认仍是返回，有历史时 `router.back()`，深链进入 error / empty 时由 `backTo` 提供可用返回。
- loading / error / empty / content 四种状态互斥渲染，同一时刻只出现一种；两个外壳一致。
- 页面壳不感知具体列表形态；网格、上传、看板等也复用同一 loading / error / empty / content 结构。

## 11. 操作流程

- 列表与详情的删除共用同一确认流程。
- `RemovalBtn` 的确认层默认使用 destructive 变体与红色 Trash2 图标；通用 `ConfirmPopover` 仍默认 secondary + Check，只有显式 `confirmVariant="destructive"` 才切换。两者可用 `actionLayout="buttons"` 改为确认/取消文字按钮。
- 删除失败保持确认开放并显示错误；成功后才关闭。
- 成功后的返回、刷新、移除由调用方决定；`RemovalBtn` 不固定执行 `router.back()`。
- `BackBtn` 可接受显式 fallback；仅当没有历史且没有 fallback 时禁用。
- `FormShell` 接收 `title`、`status`、`submit` 与可选 `validate`，默认 slot 只放字段；保存、取消文案与错误文案可通过 props 覆盖。成功与取消都 emit `close`，编辑器对父级的 `id` / `close` 接口不变。
- `FormShell` 用原生 `form` 的 submit 事件执行 `validate`（未提供则跳过）→ `submit` → `status.error` 检查；`novalidate` 让现有 schema / 外部字段错误保持为唯一校验入口。校验失败、保存失败或命令抛错时不关闭；本地 pending 与 `status.loading` 同时阻止重复提交，保存为 `type="submit"`，取消为 `type="button"`。
- `FormShell` 拥有 `FieldSet` / `FieldGroup`、标题、保存失败 `Notice` 与底栏；根为自适应 `w-full max-w-md`，字段组合仍由页面决定。`useFormModel` 只负责模态生命周期。
- `useFormModel` 的 `id` / `close` 显式类型化；模态不推断业务路由，也不在内部自动跳转；调用方可在 `onClosed` 中刷新详情与关联，避免二次编辑 seed 旧值。异步表单加载中显示 status，失败显示局部 alert 与重试；`loadingText` / `errorText` / `retryLabel` 可覆盖文案，重试只重跑 loader 和异步边界，不重置已打开的表单内容。
- `Stepper` 的 `items` 按顺序提供 `{ id, title, summary?, disabled? }`；`v-model` 是 `{ current, furthest }`，分别表示唯一展开项与当前有效输入下最远已解锁项。调用方用 `createStepperState(initialStep)` 初始化，并在输入失效时重建状态；组件不推断业务输入是否失效。
- Stepper 的标题、编号、摘要与“当前”标记统一使用项目的 12px 紧凑排版，标题只通过字重与颜色建立层级。
- `Stepper` 的默认作用域 slot 只接收 `{ item, continue }` 并渲染当前步骤内容；`continue` 进入紧邻的下一可用步骤。组件拥有编号、`h2` 内原生 button、`aria-current` / `aria-expanded` / `aria-controls`、折叠摘要、四态 `data-state`、未来与调用方禁用项、互斥且非活动不挂载的 panel、已解锁返回与标题聚焦；不增加方向键或 roving tabindex，chevron 尊重 reduced motion。

## 12. 响应式与动效

- 窄屏下标题与 actions 换行，不横向溢出。
- 主辅双列按内容量分配轨道，不机械等宽；关键表单可较窄，但使用实底、明确标题与主 variant 动作，辅助区使用 muted 文案与分隔线。DOM 顺序保持主表单在前，窄屏转为单列。
- 宽表格横向滚动，不把列压到不可读。
- 网格按断点调整列数。
- 不额外做复杂移动导航；导航形态由应用决定。
- 动效只表达状态，短促，尊重 `prefers-reduced-motion`，不引起布局位移。

## 13. 文案与本地化

- 简体中文是默认文案。
- 所有用户可见的默认文案（含 `aria-label`、确认文案、空态与错误态）都必须有 prop 或 slot 覆盖点。
- 不引入 i18n 框架。
- 日期可使用环境 locale 格式化，但不承诺多语言界面。

## 14. 准入与 Dogfood

满足以下任一条件才考虑入库：

- 同一应用模式在真实页面重复出现。
- 开发工具中独立成立的展示模式。

同时必须满足：

- 领域无关。
- 符合本规范。
- 有真实页面、可执行示例或测试作为 dogfood。
- 通过组 barrel 暴露公共 API。

其他约定：

- 保留 `Pem`、`Token`、`UUID`；不为了凑数强塞 Memo 专用组件。
- 纯 Web dogfood 采用 acrux-docs 的 Component reference / State Matrix，通过私有 workspace 的 `@geektr.cloud/acrux-ui` 使用权威源：覆盖五组、独立 auth 模块与 primitive，包含 `Pem`、`Token`、`UUID` 和 loading / error / empty 等关键状态，并配套浏览器交互与可访问性测试。
- kitchen-sink 只保留真实业务与后端集成 dogfood，不再维护静态组件展示页；dogfood 不要求全部组件进入主业务流程。
- `FormShell` 由 `MemoEditor`、`TypeEditor`、`AttachmentEditor` 验证真实提交集成，由 acrux-docs 的 FormShell / useFormModel 示例覆盖纯 Web 状态。
- 不无验证地增加预备组件。

## 15. 公共边界

- 消费方只从组 barrel 导入，不从其他组的内部文件路径导入。
- 只有显式导出的才是公共 API。
- `QrModal` 是 `display` 内部组件，由 `QrBtn` 懒加载。
- `ValueDisplay` 是 `Pem`、`Token`、`UUID` 的内部展示壳，不作为独立公共组件。
- `pem.ts` 的纯函数暂为内部实现，不承诺兼容。
- 内部 helper 没有兼容承诺；需要稳定能力时再显式导出。

## 16. 包、registry 与宿主责任

- 同一份源码只通过 shadcn-vue registry 对外分发，不维护第二份组件副本，也不发布 npm UI 包。`packages/acrux-ui` 保留为私有 workspace 模块，供内部 dogfood、测试和 registry 构建。
- 按五组源码发布，一组一个 registry item；独立 auth 模块单独一项，不拆单文件 item。包内相对路径与标准兄弟物理布局是 registry 契约，不能用宿主 alias 替代。
- registry 不附带认证协议、session、WebAuthn/OpenPGP 验签、实体路由或数据库实现；跨模块共享类型和 transport/helper 继续由 npm 非 UI 包提供。
- 不强制 `cssVars`、字体或全局 CSS。组件包不拥有主题；`components.json` 只让 shadcn CLI 定位包内组件与 kitchen-sink 的唯一主题 CSS。
- 应用拥有主题、字体与明暗策略；组件只依赖语义 token，不拥有色值。
- 应用负责提供 `background`、`foreground`、`muted`、`border`、`primary`、`info`、`success`、`warning`、`destructive` 等 token；缺少这些 token 时组件不保证正确显示。状态 token 需有明暗值与对应 `--color-*` Tailwind 映射。直接消费 workspace 源码时，宿主 Tailwind CSS 必须用 `@source` 扫描 `packages/acrux-ui/src`。
- 使用路由组件的宿主负责安装、注册 vue-router；使用模态组件的宿主负责安装、注册 vue-final-modal 并引入其样式。
- manifest 的描述、直接依赖、`registryDependencies`、`meta.acruxVersion` 与文件列表必须与源码一致；改源时同步 manifest。所有 `@geektr.cloud/*` 依赖统一使用对应 minor range，构建时执行校验。

## 17. 文档职责

- `CONTEXT.md`：稳定术语与边界，不写操作步骤。
- `docs/acrux-ui.md`：唯一详细目标规范（本文）。
- `docs/adr/`：高成本方向决策，细节链接本文。
- `AGENTS.md`：操作规则与强制检查，不复制规范全文。
- `apps/acrux-docs/packages/registry.md`：面向使用者的当前安装、依赖与源码说明，不复制内部规范全文。

保持单一事实来源；变更时先改对应层，其他文档只链接或摘要。

## 18. 审计清单

审计时逐项确认：

- [ ] 分层导入符合第 2 节；acrux-ui 不导入业务实体。
- [ ] 五组归属符合目标；公共 API 只从组 barrel 导出。
- [ ] 颜色只使用语义 token；没有具体色阶；状态不只靠颜色。
- [ ] 方角、紧凑字号、控件高度、4px 步进、`max-w-5xl` 符合第 4 节。
- [ ] 依赖已写入 manifest；`base` 最轻；重模态懒加载。
- [ ] 受控值、emits、命名与组合式函数语义符合第 6 节。
- [ ] 样式根、`class` + `cn`、attrs、`data-slot`、`variant` 符合第 7 节。
- [ ] 无障碍 DoD 逐项满足第 8 节。
- [ ] 复制、空值、标识、掩码、二维码、实体选择、页面壳、删除/返回/表单流程符合第 9–11 节。
- [ ] 响应式、动效与中文文案覆盖符合第 12–13 节。
- [ ] Dogfood 与准入条件符合第 14 节。
