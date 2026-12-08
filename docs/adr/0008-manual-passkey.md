# Passkey 登录用 @simplewebauthn/server 验签，凭据手工配置到 env

**Status**: accepted

## 背景

`@geektr.cloud/acrux-auth` 目前有 userpass 与 OIDC 两条登录路径，但都依赖长期共享的密码或第三方 IdP。Passkey 能用设备本地私钥完成公钥签名，不传输可复用凭据，适合作为个人部署的第二条登录路径。Cloudflare Workers 没有 Node 原生 WebCrypto 之外的 WebAuthn 辅助设施，也没有现成的存储层可放凭据；参考应用是单人使用的 kitchen-sink，不需要用户表，也不需要多用户凭据管理。

## 决定

在 `@geektr.cloud/acrux-auth` 内实现 passkey 登录，范围限定为「流程可验证的单凭据」而不是通用 WebAuthn 平台。

- **验签库**：服务端用 `@simplewebauthn/server` 生成与校验 registration / authentication options，并验证 attestation 与 assertion 签名。它是该系列维护最活跃的实现，覆盖 CBOR、COS E、origin / rpID 校验与签名计数读取，不手写这些解析。
- **浏览器端**：直接用原生 `navigator.credentials.create()` / `get()`，只引入 `webauthn-polyfills` 补齐旧环境缺失的 `parseCreationOptionsFromJSON` / `parseRequestOptionsFromJSON`，不引入 `@simplewebauthn/browser` 之类的 wrapper。浏览器端只需要 base64url 编解码与选项转换，wrapper 带来的抽象层对当前调用量没有收益。
- **单凭据、手工配置**：整个 kitchen-sink 只注册一把 passkey，用于验证登录流程。注册成功后接口返回 `id` 与 `public_key`，由部署者人工写入 `PASSKEY_CREDENTIAL_ID` / `PASSKEY_PUBLIC_KEY` 两个 env 值（本地 `.dev.vars`，生产 Worker vars 或 secret）；二者齐备时 passkey 登录才启用，否则路由仍挂载但 `GET /status` 为 `false`、登录端点返回 503，注册仍可用于首次引导。配置变更必须重新部署并重启 Worker 才生效，进程启动时读取一次，不做热更新。
- **参考应用接入**：kitchen-sink 在 `server/core/auth/passkey.ts` 装配路由并挂到 `/api/auth/passkey`，`rpName` 为 `Memos`，用户名取 `INITIAL_USER`；手动注册入口放在 `/auth` 认证验证页，不新增凭据管理路由或 CRUD。
- **先登录再注册**：注册接口要求已有有效 session，且 registration challenge 绑定当前 session 的 identity（写进签名值），防止匿名注册或被替换。注册完成后不自动建立新 session，登录仍走独立的 authentication 流程。
- **challenge 传递**：challenge 与 registration 绑定信息放进签名 cookie，用途前缀 `pk1.`，与 session（`s1.`）、OIDC transaction（`tx1.`）共用同一个 HMAC secret，靠前缀隔离；有效期 5 分钟。校验时删除浏览器侧 cookie，但不引入服务端 challenge 存储，因此不是服务端原子一次性：被捕获的 cookie 在 5 分钟有效期内仍有重放窗口。
- **无存储依赖**：凭据不落 KV、D1 或 Durable Object，不引入新的 binding。唯一状态是两个 env 值与短期的签名 cookie。
- **计数固定 0**：接受并忽略 `signCount`，注册时记录为 0，认证时不比较。没有克隆检测；签名验证、challenge 有效期与 origin / rpID 校验仍然生效。
- **非 discoverable**：只做 `residentKey: discouraged` / 非 conditional 的显式流程，不做 passkey autofill、不做用户名无关登录，也不做多用户凭据管理。
- **rpID 与 origin 边界**：rpID 从 `PUBLIC_ORIGIN` 的主机名推导，expected origin 也用 `PUBLIC_ORIGIN`；两者不匹配时拒绝。本地必须显式配置 `PUBLIC_ORIGIN=http://localhost:5173`：Vite 下 Worker 看到的请求 origin 可能丢失端口，不能依赖自动推导。访问也必须经 `localhost`（WebAuthn 允许 `localhost` 作为不带端口的 rpID）；`127.0.0.1` 会触发 `SecurityError`。生产必须显式配置 `PUBLIC_ORIGIN=https://memos.geektr.cloud`，且 rpID 不能含端口或路径。

## 替代方案

- **`@simplewebauthn/browser`**：省掉选项转换与 base64url 处理，但把服务端库的同源 typed API 带进前端，且与「只用原生 API」的边界相悖；当前只需两个调用，polyfill 足够。
- **凭据落 KV / D1 / DO**：能支持多用户、多设备和动态增删，但要新增 binding、迁移与生命周期管理，超出单人参考应用的验证目标。
- **discoverable / conditional UI**：体验更好，但要求 resident key 与用户名发现流程，认证接口需要处理未知用户，复杂度与当前单凭据模型不匹配。
- **校验 signCount**：需要持久化上次计数，且现代平台常返回 0，检测价值有限；与「无存储」取舍冲突。

## 代价

- **安全代价**：counter 固定 0 放弃克隆检测，凭据私钥若被复制无法从计数发现；单凭据没有备份路径，设备丢失或凭据被删后 passkey 登录不可用，只能退回 userpass / OIDC。
- **撤销靠改 env**：没有 per-user 或 per-credential 的撤销接口。吊销一把凭据只能替换 `PASSKEY_CREDENTIAL_ID` / `PASSKEY_PUBLIC_KEY`（或清空以禁用）并重新部署重启，期间无法在运行时踢掉已注册凭据。
- **注册是一次性引导**：注册接口在已启用后仍要求登录，但没有「只允许一次」的强约束；多注册的凭据不会被服务端保存，只有人工选中的那一把生效，误注册不会生效但会浪费一次流程。
- **origin / rpID 部署敏感**：`PUBLIC_ORIGIN` 缺失、端口不一致或域名变更都会让既有凭据失效，必须重新注册；本地 `http://localhost:5173` 与生产 `https://memos.geektr.cloud` 使用不同的 rpID 域，凭据不能跨环境复用。
- **浏览器兼容**：依赖 polyfill 覆盖旧浏览器的 JSON 选项 API；不支持 WebAuthn 的环境只能走其它登录方式。
