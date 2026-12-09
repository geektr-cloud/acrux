# 鉴权抽成 source-only `@geektr.cloud/acrux-auth`，协议层用 openid-client

**Status**: accepted; UI 分发由 [0015](0015-registry-only-ui.md) 修订

## 背景

目前 kitchen-sink 的「登录」只是用一个部署 secret 签名的布尔 cookie，没有身份、没有多种登录方式，也无法被其它 app 复用。需要一套能在 Cloudflare Workers 上工作、既支持本地初始凭据又支持主流 IdP 的鉴权，同时保持前端 bundle 干净。

## 决定

新增 source-only 包 `@geektr.cloud/acrux-auth`（`exports` 直接指向源码，与 `@geektr.cloud/acrux-core`、`@geektr.cloud/acrux-server` 一致），并通过 export 条件把 client 与 server 入口隔离：client export 只含登录组件与状态，server export 才引入 OIDC、cookie 与凭据校验。SPA 值导入 client 入口，Worker 值导入 server 入口，避免把协议实现或 Worker 运行时拖进前端。

- **初始凭据**：userpass 方式的账号密码由 `INITIAL_USER` / `INITIAL_PASSWORD` 注入，不做注册流程，也不落库成用户表。
- **参考应用的访问策略**：kitchen-sink 的 `GET` 请求默认公开可读，写操作（创建、更新、删除）要求已登录，替代当前「所有 `/api/*` 一律鉴权」。
- **协议层**：选 `openid-client` v6 作为 OIDC/OAuth 客户端，理由是官方支持 Workers、维护活跃、且是 OpenID Certified 实现；不采用已弃用的 Arctic，也不手写授权码、token 交换与 discovery。
- **Provider 分类**：GitHub 是纯 OAuth2（无 OIDC discovery）；Google、Cloudflare 与 Custom 走 OIDC discovery。Cloudflare 走 Access SaaS OIDC：issuer 为 `https://<team>.cloudflareaccess.com/cdn-cgi/access/sso/oidc/<clientId>`，scope `openid email profile`，身份取 ID token 的 `sub` 与 `email`；不是自托管 Access 的 `Cf-Access-Jwt-Assertion`，也不是自管 OAuth client。
- **身份模型**：identity 以 `provider + sub` 为键，同一自然人用不同 provider 登录得到不同 identity；不按 email 做隐式合并，合并需要显式绑定。
- **登录态校验**：`state`、`nonce`、PKCE verifier 放进一次性的签名 cookie，回调时校验并立即失效，不依赖服务端 session 存储。session 与 OIDC transaction 共用同一个 HMAC secret，但 signed value 带独立用途前缀（session `s1.`、transaction `tx1.`），并在 `get` 时校验前缀，防止跨 cookie 改名把匿名事务提升为登录态。
- **回调 origin**：OIDC 的 `redirect_uri` 由 `PUBLIC_ORIGIN` 推导，必须显式配置。本地经 Vite 时 Worker 看到的请求 origin 可能丢弃 5173 端口，自动推导会得到 `http://localhost/...`，与 Access 登记的回调地址不符；本地用 `http://localhost:5173`，生产用 `https://memos.geektr.cloud`，不要依赖请求 origin。
- **app 定制点**：包只负责登录流程与 identity，是否建立 session、允许哪些 identity 由 app 的 `onSuccess` 决定。kitchen-sink 的 allowlist 只放行 `geektheripper@gmail.com`。
- **组件边界**：登录组件只负责展示与触发，不感知 app 的登录态与路由；需要额外内容时由 slots 注入，而不是往组件里塞业务分支。

## 代价

- Cloudflare Access 的 allowlist 只使用 ID token 的 `email` claim，不依赖 `email_verified` 或其他附加 claim；已验证邮箱不能作为各 provider 通用的信任前提。
- `INITIAL_USER` / `INITIAL_PASSWORD`、各 provider 的 client id / secret 都是部署期 secret，缺失或轮换都要重新配置 Worker。`INITIAL_PASSWORD` 必填，并直接作为 session 与 OIDC transaction 的 HMAC secret；隔离靠 signed value 的用途前缀，而不是不同 secret。生产若需要与登录密码分离的独立强随机 secret，可作为未来可选方案，目前不新增 env。
- 目前只有本地逻辑验证；真实 IdP 的授权往返、回调 URL、跨域与 cookie 行为仍需在部署环境逐个 provider 跑通，GitHub 的 OAuth2 与 OIDC provider 的差异也要分别验证。
- export 条件的 client/server 隔离依赖导入约定，误从 client 入口导出 server 依赖会把协议层带进 SPA bundle。
