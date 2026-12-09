# acrux-ui 唯一源码包与 registry 双分发

**Status**: superseded by [0015](0015-registry-only-ui.md)

**Supersedes**: [0003](0003-source-registry-from-kitchen-sink.md)

## 背景

0003 把 kitchen-sink 中的应用组件副本同时作为 dogfood 与 registry 权威源，基础 `ui/` 树也留在 app 内。这让组件包无法独立检查与复用，并把 shadcn CLI 配置、业务 app 和发布源耦合在一起。

## 决定

- `packages/acrux-ui` 是唯一的组件权威源，包名 `@geektr.cloud/acrux-ui`，保持 public、source-only，不生成 `dist`。根入口 re-export 五组；`./base`、`./display`、`./fields`、`./page`、`./actions` 指向组 barrel，`./ui/*` 指向基础原语 barrel。
- 同一份源码继续经 `registry:build` 生成 shadcn-vue registry JSON，由 acrux-docs 托管。workspace 消费方直接编译包源码；外部消费方通过 `shadcn-vue add @acrux/<item>` 获得可编辑源码。两种分发不维护第二份组件副本。
- `src/components/acrux-ui/**` 与 `src/components/ui/**` 保持标准兄弟物理布局。跨组、跨层及 `ui/` 内部引用使用相对路径，不依赖消费方的 `@` alias。registry item 的 `registryDependencies` 负责安装相对的兄弟 `base/` 与 `ui/` 树；移动、重命名或省略这些依赖会破坏解析。
- kitchen-sink 通过 workspace 依赖 dogfood `@geektr.cloud/acrux-ui`，不保留 re-export shim。组件包自行承担完整 type-check、测试与 lint；kitchen-sink 验证业务集成和构建。
- 宿主应用负责主题 token、字体、明暗策略与 Tailwind 扫描。直接消费 workspace 源码时，宿主 CSS 用 `@source` 纳入 `packages/acrux-ui/src`。使用路由组件时宿主安装并注册 vue-router；使用模态组件时宿主安装、注册 vue-final-modal 并引入其样式。
- `packages/acrux-ui/components.json` 让 shadcn-vue CLI 在包内写入组件。其 `tailwind.css` 指向 kitchen-sink 的 `src/assets/main.css`，只定位宿主唯一主题；包内不复制主题或建立第二份全局 CSS。

## 后果

组件可脱离具体 app 独立检查，同时保留 registry 的可编辑源码分发。相对路径成为源码契约，manifest 必须同步声明直接依赖和兄弟 registry 依赖。宿主的集成责任更显式，不能只安装组件而省略主题、Tailwind 扫描或所需运行时插件。
