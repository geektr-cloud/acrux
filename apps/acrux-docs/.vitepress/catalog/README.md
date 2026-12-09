# 组件参考目录维护指南

本指南面向为 `acrux-docs` 新增或修改组件参考的维护者。读完后，你可以注册参考条目、编写确定性 Demo，并运行正确的验证命令。本指南只描述文档目录；组件实现规范见 [`docs/acrux-ui.md`](../../../../docs/acrux-ui.md)。

`manifest.ts` 是 VitePress config、动态路由、sidebar 与 Playwright 共用的轻量库存，不依赖 Vue。`index.ts` 把同一库存与按需 loader 合并；只有渲染对应参考页时才加载条目实现。`index.test.ts` 从 `packages/acrux-ui` 的真实组 barrel 和 `ui/` 目录重算公共库存，新增公共组件缺少参考条目时检查失败。

## 新增参考条目

完成以下步骤：

1. 在 `manifest.ts` 增加 group、稳定 ID、标题和用于 meta description 的简短摘要。
2. 在 `index.ts` 注册对应的条目 loader。
3. 在对应组目录新建以组件命名的条目和 Demo 文件，例如 `entries/display/Notice.ts` 与 `entries/display/NoticeDemo.vue`。
4. 在条目文件中调用 `defineReferenceEntry`，声明页面正文摘要、公共契约和 State Matrix。
5. 把 `source` 设为实际 Demo SFC 的 `?raw` 导入，使代码视图与运行示例来自同一文件。
6. 在 Demo 中只接收 `scenario: string` prop，并为每个声明的场景提供独立分支。
7. Acrux 组件只从消费方可访问的公共包入口导入，不导入内部实现；Vue、`@lucide/vue`、vue-router 等 manifest 或 peer 依赖可以直接使用。

## 编写确定性场景

每个场景独立初始化，不依赖另一个场景留下的状态。参考页只挂载一份 Demo，通过 Dark/Light 按钮切换主题，切换时保留交互状态；关联控件仍使用 `useId()`，不要硬编码重复 ID。`<script setup>` 顶层状态属于组件实例；普通 `<script>` 的模块级状态会跨实例共享，重试次数等场景状态必须放在 `setup` 中。

遵循以下约束：

- 使用固定数据、日期和 Promise 结果。
- 为 SSR 下结果不确定、会消耗 loader 或计时器、只能在浏览器完成渲染的场景设置 `clientOnly: true`。
- 让 overlay 默认关闭，通过明确交互打开。
- 不连接生产业务服务。
- 不在 Demo 中添加私有 CSS 来掩盖公共组件缺陷；在 `packages/acrux-ui` 的权威源中修复组件。
- 只有故意触发异步 loader 失败时，才在 manifest 配置 `expectedConsoleErrors`；E2E 按子串放行匹配的 console error，任何 `pageerror` 仍然失败。

## 验证参考条目

从仓库根目录运行库存检查：

```bash
pnpm --filter acrux-docs catalog:check
```

运行类型检查：

```bash
pnpm --filter acrux-docs type-check
```

构建 registry 和 VitePress 生产站点：

```bash
pnpm --filter acrux-docs build
```

安装 Playwright 浏览器后，运行三浏览器交互、可访问性和 Chromium 视觉矩阵：

```bash
pnpm --filter acrux-docs test:e2e
```

只有在有意变更视觉基线时才运行更新命令，并在提交前审查每张图片的差异：

```bash
pnpm --filter acrux-docs test:e2e:update
```

提交到 main 的基线统一通过 `Update E2E snapshots` workflow 在 CI Ubuntu/Chromium 中生成；下载 `chromium-linux-snapshots` artifact 并审查差异后再提交。本地更新只用于临时核对，避免不同主机的字体与渲染差异污染基线。
