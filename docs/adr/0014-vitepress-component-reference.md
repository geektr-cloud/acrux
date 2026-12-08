# 在 VitePress 中直接渲染组件参考

acrux-docs 直接消费 source-only 的 Acrux 公共包，以动态路由生成组件参考页，并默认进行 SSR；只有永久 pending 等无法在服务端确定的场景局部使用 `ClientOnly`。文档站拥有独立的 Tailwind 语义 token、memory-history vue-router 与 per-app vue-final-modal，示例不连接真实业务服务，也不复制 registry 源码。

公共 barrel 与 package exports 是组件库存的权威来源；每个参考条目以显式 State Matrix 覆盖公开语义状态，实际运行的场景源码同时用于代码展示。选择原生 VitePress 而不是全站 client-only 或独立 iframe gallery，是为了让文档生产构建持续验证真实的包入口、SSR、hydration、registry 和浏览器行为，同时避免第二套应用与部署边界。

## Consequences

文档站必须维护 Tailwind 与 VitePress 样式共存、demo router 隔离和唯一 ModalsContainer。新增公共组件但没有参考条目时库存检查失败；组件缺陷在 packages/acrux-ui 修复，不在文档站用私有样式掩盖。
