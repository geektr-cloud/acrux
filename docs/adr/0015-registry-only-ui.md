# Vue UI 统一由 registry 分发，npm 只承载非 UI module

**Status**: accepted

**Supersedes**: [0010](0010-acrux-ui-source-package-and-registry.md)

**Amends**: [0007](0007-acrux-auth.md)、[0011](0011-public-npm-release.md)

## 背景

acrux-ui 同时通过 npm 与 registry 分发，acrux-auth 又从 npm 导出 Vue SFC 并依赖 acrux-ui。宿主已经通过 registry 安装本地 UI 时，auth 的传递 npm 依赖会带入另一套 UI 源码，产生重复权威源、额外 `@source` 配置和版本耦合。继续为每个 UI module 维护两个分发适配器，也使发布顺序与文档接口持续膨胀。

当前没有需要保留兼容通道的外部消费者。项目选择一次性替换分发模型，不保留旧 npm UI 入口、弃用期或迁移指南。

## 决定

- 所有 Vue SFC 只通过 shadcn-vue registry 分发。`packages/acrux-ui` 保留为私有 workspace 模块，继续承载唯一 UI 源码、类型检查、测试与 registry 构建；不再发布 npm，也不要求内部 workspace 消费改为复制源码。
- `base`、`display`、`fields`、`page`、`actions` 保持五组应用模式。`AuthLogin`、`AuthError`、`PubKeyClient` 及其 UI 私有类型和 shell 命令 helper 移到 `acrux-ui/auth`，作为非五组的 opt-in registry item，不塞进 `actions`，也不修改根入口的五组语义。
- `@geektr.cloud/acrux-auth` 删除 Vue SFC 与 acrux-ui 依赖，只保留认证协议、session、Passkey/OpenPGP、浏览器 transport/helper 和跨 module 共享类型。`AuthLogin` 不直接调用协议；`PubKeyClient` 仅通过窄的共享类型 seam 与协议相交。
- 跨 module 共享类型使用 npm 独立文件和窄子路径，例如 `@geektr.cloud/acrux-auth/pubkey-types`。UI 私有 props、emits、slots 与流程状态类型随 registry 源码；registry 不从 npm 根 barrel 引入共享类型，也不复制 DTO。
- registry 继续使用 `/r/acrux-ui/v0/`，该路径表示当前 latest，不承诺不可变快照。所有 `@geektr.cloud/*` manifest 依赖统一使用对应 minor range；每个 item 写入 `meta.acruxVersion`，registry 构建校验版本范围、依赖一致性和文件存在性。
- npm 发布矩阵缩减为 `core`、`server`、`auth`、`eslint-config`。`packages/acrux-ui/package.json` 的版本继续与它们同步，仅用于 registry 元数据、文档发布线和构建校验。npm 完成后才部署 docs/registry。
- 内部 workspace 构建继续直接编译 `packages/acrux-ui` 源码，以保留 dogfood 与测试能力；外部消费统一使用 registry。registry 的真实安装测试在消费端验证相对路径、非 UI npm 依赖和宿主 Tailwind 责任。

## 后果

- UI 源码只有一份，npm 包不再携带 Vue SFC；acrux-ui 与 acrux-auth 的循环依赖和双重 UI 来源消失。
- registry 消费方拥有可编辑副本，升级需要重新 add 并合并本地修改。npm 的不可变 UI tarball 与集中升级能力不再存在，`v0` 的 latest 内容会随部署变化。
- `AuthLogin`、`PubKeyClient` 的 UI 测试迁入 acrux-ui renderer 体系。真实 OIDC、WebAuthn、OpenPGP 与 Worker 行为不由本次分发调整改变，仍需宿主验证。
- `createAuthClient`、附件协议抽包与 Collection 合并不在本次范围。Collection 继续保持 core/server 镜像 seam；附件等单消费者场景不预先新增 package 或 adapter。
