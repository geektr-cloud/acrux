# CRUD 应用用一个 Worker 同时承载 SPA 与 API

**Status**: accepted

把 Vue SPA 与 `/api/*` 的 Hono JSON API 放在同一个 Cloudflare Worker 里：SPA 构建产物通过 `ASSETS` binding 提供，API 由 Worker 路由处理，而不是 SPA 放 Cloudflare Pages、API 单独一个 Worker。这样前后端天然同源：签名 cookie 直接生效，不需要 CORS，Hono RPC 客户端用相对路径即可，一次部署同时更新两端。

代价是 SPA 与 API 的发布节奏被绑定，Worker 变更会同时影响静态资源与接口；改成分离托管则要重新处理鉴权、cookie 域名与客户端 base URL。参考应用的接口与静态资源面向同一域名、部署节奏一致，分离部署没有足够收益，因此选择单 Worker。
