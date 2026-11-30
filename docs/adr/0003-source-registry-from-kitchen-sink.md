# acrux-ui 以 shadcn-vue 源码 registry 分发

**Status**: superseded by [0010](0010-acrux-ui-source-package-and-registry.md)

展示层组件（`base` / `display` / `fields` / `page` / `actions`）不发布成 npm 包，而是把 kitchen-sink 中真实使用的副本作为权威源，经 `registry:build` 编译成 shadcn-vue registry JSON，再由 acrux-docs 同域发布；消费方执行 `shadcn-vue add @acrux/<item>` 后得到可编辑的源码副本。这样消费方可以按自己的设计直接改组件，基础 `ui/` 依赖由 `registryDependencies` 自动落到消费方的 `@/components/ui`，避免把整套 shadcn 基础组件 vendoring 进一个包。

代价是没有 semver 版本与自动升级：组件变更后要重建 registry，消费者需重新 add 并手工合并，manifest 也要同步维护；kitchen-sink 必须持续扮演 dogfood 源，否则 registry 会与真实使用脱节。作为交换，组件永远以源码形态存在，不会出现「想改但被包边界挡住」的情况。
