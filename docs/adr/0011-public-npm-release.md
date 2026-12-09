# 公开 npm 包使用 geektr.cloud scope 并保留 registry namespace

**Status**: accepted; npm 发布范围由 [0015](0015-registry-only-ui.md) 修订

**Amends**: [0002](0002-source-only-workspace-packages.md)、[0010](0010-acrux-ui-source-package-and-registry.md)

## 决定

五个可复用库以 `@geektr.cloud/acrux-core`、`@geektr.cloud/acrux-server`、`@geektr.cloud/acrux-auth`、`@geektr.cloud/acrux-ui`、`@geektr.cloud/acrux-eslint-config` 公开发布；首个版本统一为 `0.1.0`，采用 MIT 许可证。它们继续直接分发 TypeScript / Vue 源码，不增加 `dist` 构建。

`@acrux` 不再是 npm scope，但继续作为 shadcn-vue registry namespace，`@acrux/<item>` 与 `/r/acrux-ui/v0/` 公共端点保持不变。两者属于不同分发系统，不做联动改名。

首轮发布使用维护者本地 npm 凭据，按 `core` / `server` / `eslint-config` → `ui` → `auth` 的顺序执行；包存在后绑定 GitHub OIDC Trusted Publishing，后续由 `.github/workflows/release.yml` 手动触发统一版本发布与 GitHub Release。registry 只在其 npm 依赖可安装后重建并部署。

## 后果

公开包名与源码导入路径形成难以撤回的公共契约。消费方必须能编译 TypeScript，使用 auth/UI 时还必须处理 Vue SFC。workspace 开发仍使用 `workspace:*`，发布时由 pnpm 转换为实际版本；npm 与 registry 的命名必须分别维护，不能通过全局 scope 替换同步。
