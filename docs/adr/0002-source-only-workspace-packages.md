# workspace 包以 TypeScript 源码被消费

**Status**: accepted

`@geektr.cloud/acrux-core`、`@geektr.cloud/acrux-server` 与 `@geektr.cloud/acrux-auth` 的 `exports` 直接指向 `src/` 中的源码，不生成 `dist`。Vite、vue-tsc 与消费方 app 直接编译 workspace 或 npm 包中的源码，只有一份事实来源，不会出现「改了源码但忘了 rebuild」的陈旧产物，也不需要维护 watch 构建。私有 workspace 的 `@geektr.cloud/acrux-ui` 额外暴露五组、独立 `auth` 子路径与 `./ui/*` 基础原语入口；它面向外部应用的源码复制分发见 [0015](0015-registry-only-ui.md)。

代价是这些包不能被当作预编译 npm 产物直接消费，消费方必须能编译 TypeScript；`@geektr.cloud/acrux-ui` 的消费方还必须能编译 Vue SFC。包边界只靠导入约定维持，而不是构建产物。替代方案（tsup / rollup 预构建）会引入双份产物、sourcemap 与 watch 链，对当前规模的内部 workspace 不值得。
