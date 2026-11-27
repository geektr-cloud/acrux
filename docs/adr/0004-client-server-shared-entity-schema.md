# 实体 schema 是前后端共享契约，但只共享 client-safe 部分

**Status**: accepted

每个 CRUD 实体在 `server/core/<entity>/` 下同时定义数据形状、zod 校验、`newItem` 与 drizzle 行类型断言；SPA 通过 `index.ts` 这个 client-safe barrel 值导入这些定义，Hono RPC 也从同一处取类型。`routes.ts`、`@server/db`、`@server/index` 与 `@server/middlewares` 保持 server-only，因为它们的值导入会把 `cloudflare:workers` 拉进前端 bundle。

替代方案是前后端各维护一份 DTO，或做代码生成，但都会产生漂移与额外生成步骤。共享 schema 的代价是 barrel 纪律必须靠约定维持：`index.ts` 永远不能 re-export `routes.ts`，新增文件时也要判断它是否 client-safe；一次误导出就会在前端构建时暴露为 Worker 运行时依赖。
