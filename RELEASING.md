# 发布

四个非 UI 公开包使用同一个版本号：

- `@geektr.cloud/acrux-core`
- `@geektr.cloud/acrux-server`
- `@geektr.cloud/acrux-auth`
- `@geektr.cloud/acrux-eslint-config`

它们保持 source-only。`workspace:*` 只在仓库开发期使用；先用 `pnpm pack` 生成 tarball，再用 `npm publish <tarball> --access public` 发布，确保内部依赖被转换成实际版本。

Vue SFC 不通过 npm 发布。`packages/acrux-ui` 保留为私有 workspace 源码、测试与 registry 构建模块；其 `version` 与上述包保持一致，用于 registry `meta.acruxVersion`、文档发布线和非 UI 依赖范围校验。registry 继续发布到 `/r/acrux-ui/v0/`，在四个 npm 包完成后随 docs 一起部署。

## 后续发布

1. 将四个公开包与 `packages/acrux-ui/package.json` 的 `version` 改成同一个新版本，运行 `pnpm install` 并提交。
2. 确认 CI、`pnpm type-check`、`pnpm test:run`、`pnpm build` 与 `pnpm --filter acrux-docs build` 通过。registry 构建会校验所有 `@geektr.cloud/*` 依赖使用对应 minor range。
3. 推送到 `main`，再手动运行 `.github/workflows/release.yml`，输入完全相同、不带 `v` 的版本号。
4. workflow 会重新验证、打包，用 GitHub OIDC Trusted Publishing 发布缺失的 npm 版本，再触发 docs/registry 部署，并创建或更新对应的 `v<version>` GitHub Release 及四个 tarball assets。已存在的 npm 版本会跳过，允许部分失败后重跑。
5. docs workflow 仅支持手动触发，避免版本提交推送先于 npm 发布 registry。普通文档变更验证后可手动运行 `acrux-docs.yml`；版本发布统一由 `release.yml` 在 npm 步骤完成后触发。

每个包的 npm Trusted Publisher 配置为：

- GitHub repository：`geektr-cloud/acrux`
- Workflow filename：`release.yml`
- Environment：留空
- Allowed actions：允许直接 `npm publish`（只保留 staged publishing 不能满足此 workflow）

workflow 使用 `id-token: write`，不需要 `NPM_TOKEN`。新建的 Trusted Publisher 配置需要在 2 天内完成一次成功的 OIDC publish，否则会过期；若首轮仅使用本地发布，应在下一轮发布前重新检查绑定状态。

## 首轮 bootstrap

包不存在时无法配置 Trusted Publisher。维护者先运行 `npm login --registry=https://registry.npmjs.org`，完成验证、打包后按拓扑顺序本地公开 publish：`core`、`server`、`eslint-config`、`auth`。包创建后再绑定上述 OIDC 配置。UI 不参与 npm bootstrap；registry 只在相关 npm 依赖可安装后部署。

`0.1.0` 已采用此 bootstrap 方式；不要重复发布同一版本。
