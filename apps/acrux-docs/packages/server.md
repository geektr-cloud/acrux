# @geektr.cloud/acrux-server

服务端抽象（源码位于 `packages/acrux-server`）。Hono + Drizzle (D1)。无 `cloudflare:workers` 耦合。

## API

### `createCrudRoutes(opts)`

从 drizzle 表 + zod create/upsert schema 生成标准 6-endpoint CRUD 路由，是前端 `useCachedCollection` 的服务端镜像。`db` 实例注入，不内部 import。`GET /` 一次性返回全部行。

```ts
import { createCrudRoutes } from "@geektr.cloud/acrux-server";

export const typeRoutes = createCrudRoutes({
  db,
  table: schema.types,
  create: typeSchema.create.body,
  upsert: typeSchema.upsert.body,
  orderBy: (t) => [desc(t.createdAt)],
});
```

### `createPaginatedRoutes(opts)`

offset 分页路由，前端 `usePaginatedCollection` 的服务端镜像。仅 `GET /` 不同：`GET /?page&limit&filter` → `{ items, total }`（`offset = (page-1)*limit`，`total` 由 `count()` 取），其余 5 端点同 `createCrudRoutes`。`filterWhere?: (filter: string) => SQL | undefined` 把不透明 filter 串翻译成 WHERE（同时作用于列表与 count）。`defaultLimit`(20) / `maxLimit`(100) 钳制每页条数。

### `createCursorRoutes(opts)`

cursor 分页路由，前端 `useCursorCollection` 的服务端镜像。`GET /?cursor&limit&filter` → `{ items, nextCursor }`。游标恒为 `id` 列（UUIDv7 单调，序 ≈ 创建序）；多取 1 行探测下一页，溢出时 `nextCursor` = 本页末行 id，否则 null。`direction`(`desc` 默认 / `asc`) 同时驱动排序与游标比较。`filterWhere` / `defaultLimit` / `maxLimit` 同上。

### `crudBase(opts)`

三个工厂共享的内部基底：生成除 `GET /` 之外的 5 个读/写端点的 Hono 链。一般不直接调用——需要自定义列表端点时可在其上续接 `.get("/", …)`。

### Lifecycle hooks

所有工厂共享以下可选 hook（定义在 `CrudBaseOptions` 上）：

| Hook | 签名 | 触发时机 | 返回值 |
|------|------|----------|--------|
| `beforeCreate` | `(data, db) => Promise<Partial<TCreate> \| void> \| ...` | `POST /` 与 `PUT /`（无 id）插入前 | 返回 `Partial<TCreate>` 则浅合并入写库数据（如注入 token、tenantId）；void 则不变 |
| `afterCreate` | `(row, db) => Promise<void>` | 同上，插入后 | — |
| `beforeUpdate` | `(id, data, db) => Promise<Partial<TCreate> \| void> \| ...` | `PUT /:id` 与 `PUT /`（有 id）更新前 | 同 `beforeCreate` |
| `afterUpdate` | `(row, db) => Promise<void>` | 同上，更新后 | — |
| `beforeDelete` | `(id, db) => Promise<void>` | `DELETE /:id` 删除前（行确认存在后） | — |
| `afterDelete` | `(row, db) => Promise<void>` | `DELETE /:id` 删除后（`row` 来自 `RETURNING`） | — |

任一 hook 抛错即中止操作，由 `ErrorHandler` 序列化为 `{ status, error }`。

`beforeCreate` / `beforeUpdate` 示例（自动生成 token）：

```ts
export const clientRoutes = createCrudRoutes({
  db, table: schema.clients, create: clientSchema.create.body, upsert: clientSchema.upsert.body,
  beforeCreate: (data) => ({ ...data, token: genToken() }),
});
```

### `serialize` hook

三个列表工厂均支持 `serialize?(rows: Row[]) => Out[] | Promise<Out[]>`，在 `GET /` 返回前对列表行做批量后处理。批量签名避免 N+1（如 join 附件必须 `inArray` 批量查）。

```ts
export const memoRoutes = createPaginatedRoutes({
  db, table: schema.memos, create: memoSchema.create.body, upsert: memoSchema.upsert.body,
  notFound: "Memo not found",
  orderBy: (t) => [desc(t.pinned), desc(t.createdAt)],
  filterWhere,
  serialize: withAttachments, // (memos: Memo[]) => Promise<MemoWithAttachments[]>
  beforeDelete: async (id, db) => {
    await db.delete(schema.memoAttachments).where(eq(schema.memoAttachments.memoId, id));
  },
});
```

### Factory applicability boundary

工厂适用于 JSON in / JSON out 的标准 CRUD。以下场景应手写 `new Hono()`（或链到 `crudBase(opts)` 保留 5 个共享端点）：

- 请求体非 JSON（multipart 上传、二进制流）
- 响应体非 JSON（Range 流、自定义响应头）
- 非 CRUD 形态（webhook、批量操作、代理端点）

这些场景复用 primitives：`paginatedList`、`cursorList`、`paramId`、`HttpErr`、`clampLimit`、`validJson`。写操作有副作用（KV 写、外部 API、审计）时优先用 `beforeCreate` / `afterCreate` / `beforeUpdate` / `afterUpdate` / `beforeDelete` / `afterDelete` hook，而不是拆工厂。

### `HttpErr(status, message)` / `ErrorHandler`

抛出 `HttpErr`，全局 `ErrorHandler` 序列化成 `{ status, error }` JSON。

### `paramId` / `paramIdOrName` / `validJson`

Hono 校验件与 zod 辅助。