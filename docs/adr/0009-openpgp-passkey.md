# OpenPGP 授权 Passkey 注册，签名解析与验签放进 `@geektr.cloud/acrux-auth`

**Status**: accepted

## 背景

[0008](0008-manual-passkey.md) 的单凭据 Passkey 只能人工把注册结果写回 env 再重启，缺少一条可自助、又不依赖长期共享密码的凭据引导路径。已有 PGP 私钥的用户可以用 detached 签名证明对公钥的控制，适合作为注册 Passkey 的授权手段；同一套签名能力也能复用于其它关键业务操作，不应只为 Passkey 写死。

需求边界明确排除 SSH：不读 `authorized_keys`、不解析 SSHSIG、不接受本地 key path。只处理 OpenPGP，避免把两套签名生态混进同一套信任模型。

## 决定

- **通用能力放包里**：`@geektr.cloud/acrux-auth` 提供通用的 OpenPGP 签名引导组件，以及公钥解析（resolve）与验签（verify）服务，可供 Passkey 之外的业务操作复用。OpenPGP 只在服务端值导入；SPA 不含 `openpgp`，前端只负责触发签名与回传 armored detached signature。kitchen-sink 在此之上接入匿名 PGP 授权的 Passkey 注册。
- **公钥来源**：部署 env `INITIAL_PUBLIC_KEY` 是信任起点，支持 inline armored PGP、`github:user`、`gitlab:user`、HTTPS 上的 PGP 文件、裸 email 走 WKD、以及 ubuntu/openpgp keyserver 的 key ID 或 fingerprint。
- **解析与缓存**：`createPubKeyResolver` 默认 `autoStart`，构造即尝试解析；Workers 禁止 module global 异步 I/O，kitchen-sink 因此传 `autoStart: false`，在首个 `/api/auth/pubkey` 请求上下文调用 `ensureStarted()`，并用 `executionCtx.waitUntil` 把首次解析挂到该请求生命周期，避免响应返回后 fetch 被取消。首次解析失败只记录 status / error，不影响启动，之后由手动 refresh 重试；成功后按 isolate 缓存到进程结束。手动匿名 refresh 与首次解析共享在途 singleflight；刷新失败时保留旧缓存继续服务。
- **凭据集合**：Passkey 登录可用凭据由两部分组成：启动时读入的静态 `PASSKEY_*`，以及之后通过 PGP 授权新增的多组内存凭据。内存凭据不保存 username，也不与任何账户建立关系。它们只在当前 isolate 有效，重启、部署更新或 isolate 漂移后失效。0008 的「登录后注册、人工导出 env」流程保留，用于生成新的静态 `PASSKEY_*`。
- **注册顺序**：浏览器先以匿名 attestation type none 创建 Passkey，匿名端点只校验 WebAuthn 挑战、origin 与 RP，返回 credential id 与 COSE 公钥；再由前端生成 UUIDv7，拼出 `${uuidv7}:${username}:${passkey_credential_id}:${passkey_public_key}`，用户用 gpg 生成 detached armor 签名；服务端验签通过后把该凭据加入内存凭据集合。
- **授权边界**：匿名 attestation type none 只校验 WebAuthn 挑战、origin 与 RP，并抽取 COSE 公钥；它不证明浏览器持有对应私钥，也不是授权边界。无 pending 状态使 `POST /api/auth/pubkey/register` 无法证明调用方走过 attestation 端点。唯一授权是所选 OpenPGP 私钥对 `${uuidv7}:${username}:${passkey_credential_id}:${passkey_public_key}` 原始 message 的有效签名；下述 PowerShell 兼容只允许确定的传输字节差异，不改变业务内容。
- **验签范围**：服务端只验证前端选定的 primary fingerprint 及其所属 signing subkey，不遍历解析结果里的所有密钥。签名必须绑定本次提交的 credential public key。
- **Windows PowerShell 字节兼容**：`verifyDetachedSignature` 对 string message 有且仅有两个 byte-level 候选：先验原始 UTF-8 bytes，失败后验 `EF BB BF + 原始 UTF-8 bytes + 0D 0A`。任一候选通过相同的 binary detached、primary fingerprint / signing subkey、多签名及当前撤销 / 过期检查即接受。`Uint8Array` 输入语义不变；不做 trim、通用 LF / CRLF 归一化或独立 BOM 去除，其它变体仍拒绝。UUID、username 与 credential 后缀始终绑定请求中的原始 message。
- **消息时效**：消息内嵌的 UUIDv7 生成时间即 Message Timestamp，服务端以它判断时效，不用请求到达时间或 PGP 签名时间。允许最多 60 秒未来偏移，有效窗口 5 分钟。
- **无 pending 状态**：不引入服务端 pending 存储。有效窗口内消息可重放，但同一 credential id 幂等：重复注册不新增条目，同一 id 携带不同 public key 则拒绝。
- **密钥状态**：验签时检查 PGP 密钥的过期与撤销状态，过期或已撤销的公钥不能完成注册。

## 替代方案

- **SSH / SSHSIG / `authorized_keys`**：生态更贴近服务器运维，但会引入 SSH 密钥解析、allowlist 文件与本地路径信任，和 OpenPGP 形成两套模型；明确不做。
- **服务端 pending 表或 KV**：能做到一次性 nonce 与严格防重放，但需要新 binding、迁移和清理；当前优先保持无存储，接受窗口内重放。
- **持久化内存凭据**：把动态凭据写入 D1 / KV / DO 可跨重启保留，但要处理迁移、撤销与多用户归属，超出参考应用验证范围。
- **只认单一公钥来源**：只支持 inline key 或只支持 WKD 更简单，但用户已有的 GitHub / GitLab / keyserver 公钥无法直接使用，引导成本高。
- **前端引入 `openpgp`**：可在浏览器完成验签，但会把大体积密码学实现带进 SPA，也扩大信任面；验签只在服务端做。

## 代价

- **重放窗口**：没有服务端 pending 与一次性 nonce，签名在 5 分钟有效窗口内可被重放；幂等键只覆盖 credential id，不能阻止同一消息被再次提交。
- **attestation 不证明私钥持有**：匿名 attestation type none 只校验挑战、origin 与 RP 并抽取 COSE 公钥，`/api/auth/pubkey/register` 又无法证明调用方走过 attestation 端点，因此可以登记浏览器并不持有私钥的 COSE 公钥。OpenPGP 签名只证明授权者同意该精确 message，不补足这项证明。
- **首个请求可能读到 loading**：解析推迟到首个 `/api/auth/pubkey` 请求才启动，该请求（尤其 `GET /keys`）可能拿到 `loading` 或空缓存，客户端需重试或等待。这是启动时机的竞态，不意味着人工 refresh 是必需步骤。
- **非持久状态**：per-isolate 公钥缓存与内存凭据都不是生产级持久方案。多 isolate、冷启动与部署更新会造成凭据缺失或解析结果不一致；用户需要重新走 PGP 授权，或回到人工导出 env 的路径。
- **匿名 refresh 是有意接受的风险**：refresh 不要求登录，可被用来反复触发外部解析请求；singleflight 只合并并发，不提供速率限制。
- **信任起点集中**：`INITIAL_PUBLIC_KEY` 指向谁，谁就能注册 Passkey。它没有多用户、撤销列表或按来源分权。
- **验签范围收窄**：只验证前端选定的 primary fingerprint 与其 signing subkey，选错密钥或把签名挂在非 signing subkey 上会失败；解析结果中的其它密钥不参与。
- **与 0008 并存**：静态 `PASSKEY_*` 的人工配置流程继续保留，本文不修改 0008 的历史决定，只追加动态、可自助的凭据来源。
