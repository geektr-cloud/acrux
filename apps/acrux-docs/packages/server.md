# @geektr.cloud/acrux-server

本参考面向使用 Hono、Drizzle 与 Cloudflare D1 构建 JSON API 的开发者。你可以在这里选择路由工厂，核对端点、生命周期 hook、分页和错误契约，并找到自定义路由所需的公共工具。本页不介绍前端调用方式；对应集合见 [core 参考](/packages/core#使用集合抽象)。

`@geektr.cloud/acrux-server` 提供 cached、offset 分页和 cursor 分页三种路由工厂。应用注入数据库、Drizzle 表和 Zod schema；包不会创建数据库、实体、鉴权中间件或 Hono 应用实例。

按任务跳转：

- [选择路由工厂](#选择路由工厂)或[创建 CRUD 路由](#创建-crud-路由)。
- 创建 [offset](#创建-offset-分页路由)或 [cursor](#创建-cursor-分页路由)分页路由。
- [配置生命周期 hook](#配置生命周期-hook)或[序列化列表行](#序列化列表行)。
- [组合自定义路由与列表查询](#组合自定义路由与列表查询)或[校验请求与处理错误](#校验请求与处理错误)。

## 安装 server

在服务端项目中运行以下命令：

```bash
pnpm add @geektr.cloud/acrux-server \
  hono \
  @hono/zod-validator \
  drizzle-orm@1.0.0-rc.6 \
  zod
```

server 是 source-only 包，`exports` 直接指向 TypeScript 源码。宿主构建工具必须能够编译依赖中的 TypeScript，不需要 `dist` 入口。

`drizzle-orm` peer dependency 精确要求 `1.0.0-rc.6`。`Db` 是 Drizzle D1 数据库类型，但包自身不导入 `cloudflare:workers`，数据库连接仍由应用创建和注入。

## 选择路由工厂

三种工厂共享五个条目与写操作端点，只有 `GET /` 不同：

| 工厂                    | 前端镜像                 | `GET /` 响应            | 适用场景                       |
| ----------------------- | ------------------------ | ----------------------- | ------------------------------ |
| `createCrudRoutes`      | `useCachedCollection`    | `Out[]`                 | 需要一次获取并缓存的小型全集。 |
| `createPaginatedRoutes` | `usePaginatedCollection` | `{ items, total }`      | 需要页码和总数的 offset 列表。 |
| `createCursorRoutes`    | `useCursorCollection`    | `{ items, nextCursor }` | 需要按 ID 游标追加的列表。     |

`Out` 默认等于数据库行类型 `Row`；配置 `serialize` 后，列表响应可以是批量转换后的类型。

## 共享基础选项与端点

### 基础选项

三个路由工厂共享以下基础选项：

| 选项        | 类型                                | 说明                                         |
| ----------- | ----------------------------------- | -------------------------------------------- |
| `db`        | `Db`                                | 应用注入的 Drizzle D1 数据库。               |
| `table`     | `CrudTable`                         | 带 `id` 列的 Drizzle SQLite 表。             |
| `create`    | `ZodType<TCreate>`                  | `POST /` 与 `PUT /:id` 的 JSON body schema。 |
| `upsert`    | `ZodType<TUpsert>`                  | `PUT /` 的 JSON body schema，包含可选 `id`。 |
| `notFound`  | `string`                            | 可选 404 文案，默认 `Not found`。            |
| `serialize` | `(rows) => Out[] \| Promise<Out[]>` | 可选列表批量转换，默认原样返回。             |

生命周期 hook 也属于基础选项，见[配置生命周期 hook](#配置生命周期-hook)。

### 端点契约

下表列出三种工厂共享的五个端点：

| 端点          | 输入                               | 成功响应                | 失败行为                                            |
| ------------- | ---------------------------------- | ----------------------- | --------------------------------------------------- |
| `GET /:id`    | UUID 路径参数 `id`                 | `200`，单行 `Row`。     | 非 UUID 返回 `400`；不存在返回 `404`。              |
| `POST /`      | `create` JSON body                 | `200`，插入行。         | body 校验失败返回 `400`。                           |
| `PUT /`       | `upsert` JSON body                 | `200`，插入或更新行。   | body 校验失败返回 `400`；带未知 `id` 时返回 `404`。 |
| `PUT /:id`    | UUID 路径参数与 `create` JSON body | `200`，更新行。         | 参数或 body 校验失败返回 `400`；不存在返回 `404`。  |
| `DELETE /:id` | UUID 路径参数 `id`                 | `200`，被删除的 `Row`。 | 非 UUID 返回 `400`；不存在返回 `404`。              |

所有写端点成功时都返回 `200`，不返回 `201` 或 `204`。

`PUT /` 根据 body 中的 `id` 分派：

- 有真值 `id` 时只更新已存在行，不为未知 ID 插入。
- 没有 `id` 或 `id` 为空字符串时走创建分支。

`PUT /:id` 使用 `create` schema，而 `PUT /` 使用 `upsert` schema。工厂没有独立的 PATCH 端点或 partial update schema。

表必须提供 `id` 列，路径中的 ID 必须是 UUID。工厂不生成主键；应用应通过数据库 default、Drizzle `$defaultFn` 或写入数据提供 ID。非 UUID 主键不能直接用于这些共享端点。

## 创建 CRUD 路由

`createCrudRoutes(options)` 在共享选项上增加可选 `orderBy: (table) => SQL | SQL[]`，用于全集列表排序，默认 `desc(id)`。

### 完整示例

以下示例来自 kitchen-sink 的分类路由，包含真实 import、排序和删除前引用清理：

```ts
import { asc, eq } from "drizzle-orm";
import { createCrudRoutes } from "@geektr.cloud/acrux-server";
import { db, schema } from "@server/db";
import * as typeSchema from "./schema";

export const typeRoutes = createCrudRoutes({
  db,
  table: schema.types,
  create: typeSchema.create.body,
  upsert: typeSchema.upsert.body,
  notFound: "Type not found",
  orderBy: (table) => [asc(table.name)],
  beforeDelete: async (id, db) => {
    await db.update(schema.memos).set({ typeId: null }).where(eq(schema.memos.typeId, id));
  },
});
```

`@server/db` 和 `./schema` 是应用自己的数据库与实体模块。这个 `GET /` 返回按名称升序排列的完整分类数组。

cached 列表没有内置分页或过滤。大表或只需要当前页的数据应使用分页工厂。

## 创建 offset 分页路由

`createPaginatedRoutes(options)` 在共享选项上增加 `filterWhere`、`defaultLimit` 和 `maxLimit`。列表端点接收 `page`、`limit` 和 `filter` 查询参数，并返回：

```ts
{
  items: Out[];
  total: number;
}
```

查询参数遵循以下规则：

- `page` 默认从 `1` 开始；缺省、非整数或小于 `1` 时回退到 `1`。
- `limit` 默认 `20`；缺省、非数字、非整数或小于 `1` 时回退到 `defaultLimit`。
- 超过 `maxLimit` 的 `limit` 被限制为 `maxLimit`，其默认值为 `100`。
- `filter` 默认为空字符串。`offset` 按 `(page - 1) * limit` 计算。
- `orderBy` 默认 `desc(id)`，可返回一个或多个 SQL 表达式。

`filterWhere(filter)` 把不透明字符串翻译为 Drizzle `SQL | undefined`，同时作用于列表查询和 `count()`。只要配置了该函数，它也会收到空字符串，因此实现必须自行处理无筛选条件的情况。

列表查询与 `count()` 是两条独立查询，不处于同一事务快照中。

## 创建 cursor 分页路由

`createCursorRoutes(options)` 只按 `id` 列排序和翻页，不支持 `orderBy`。列表端点接收 `cursor`、`limit` 和 `filter`，并返回：

```ts
{
  items: Out[];
  nextCursor: string | null;
}
```

`direction` 为 `desc` 或 `asc`，默认 `desc`。它同时决定 ID 排序和游标比较：降序读取 `id < cursor`，升序读取 `id > cursor`。`defaultLimit`、`maxLimit`、`limit` 回退规则和 `filterWhere` 与 offset 工厂一致。

实现多取一行来检测下一页。存在溢出时，`nextCursor` 是本页末行的 ID；否则为 `null`。空字符串游标被视为首屏，字面量字符串 `"null"` 则会被当作真实游标。首屏请求应省略 `cursor`，不要发送 `cursor=null`。

## 配置生命周期 hook

三种工厂共享以下可选 hook：

| Hook           | 签名与触发时机                                             | 返回与失败行为                                                                    |
| -------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `beforeCreate` | `(data, db)`；`POST /` 与 `PUT /` 无 ID 分支写库前。       | 同步或异步返回 `Partial<TCreate> \| void`；patch 浅合并到写库数据。抛错阻止写入。 |
| `afterCreate`  | `(row, db)`；插入后。                                      | 返回 `Promise<void>`。抛错时插入已完成，但请求返回失败。                          |
| `beforeUpdate` | `(id, data, db)`；`PUT /:id` 与 `PUT /` 有 ID 分支更新前。 | 同步或异步返回 patch；抛错阻止更新。                                              |
| `afterUpdate`  | `(row, db)`；更新后。                                      | 返回 `Promise<void>`。抛错时更新已完成，但请求返回失败。                          |
| `beforeDelete` | `(id, db)`；确认行存在后、删除前。                         | 返回 `Promise<void>`；抛错阻止删除。                                              |
| `afterDelete`  | `(row, db)`；删除后，`row` 来自 `RETURNING`。              | 返回 `Promise<void>`。抛错时删除已完成，但请求返回失败。                          |

before hook 返回的 patch 在 Zod 校验之后合并，不会再次经过 schema。hook 必须保证注入值符合数据库和业务约束。

工厂不把写入与 hook 包进事务，也不提供补偿。after hook 的副作用失败不会回滚已完成的写入；需要原子性时，在应用层设计事务或避免把关键写入放在 after hook 中。

以下示例在创建前注入 token，返回的是 patch，不需要展开原 `data`：

```ts
import { createCrudRoutes } from "@geektr.cloud/acrux-server";

const clientRoutes = createCrudRoutes({
  db,
  table: schema.clients,
  create: clientSchema.create.body,
  upsert: clientSchema.upsert.body,
  beforeCreate: () => ({ token: generateToken() }),
});
```

`db`、`schema`、`clientSchema` 和 `generateToken` 由应用提供。

## 序列化列表行

三种工厂都支持 `serialize(rows)`，只作用于列表 `GET /`。它接收全集或当前页切片，并同步或异步返回 `Out[]`。`GET /:id` 仍返回原始 `Row`，不会经过 `serialize`。

批量签名用于一次查询富化整页数据，避免逐行查询产生 N+1。例如，为 memo 添加附件时，先收集当前页所有 memo ID，再用 `inArray` 做一次关联查询，最后在内存中按 memo ID 归组。

完整的已编译实现见 [`apps/kitchen-sink/server/core/memos/routes.ts`](https://github.com/geektr-cloud/acrux/blob/main/apps/kitchen-sink/server/core/memos/routes.ts)：其中 `withAttachments` 是 `serialize`，`filterWhere` 展示空筛选与 JSON 筛选的处理。

## 组合自定义路由与列表查询

### `crudBase(options)`

创建除列表外的五个共享端点，并返回可继续链式调用的 Hono 实例。它是公共组合点，适用于需要自定义 `GET /` 但保留标准详情与写操作的场景。

保持 Hono 链式调用，不要把端点拆成独立注册语句，否则 `hc<AppType>` 可能丢失精确的 RPC 类型。也可以在工厂返回值上继续链式添加关联资源端点；memo 的 `GET /:id/attachments` 示例见上节链接。

以下场景应手写 Hono 路由，或只在适合时复用 `crudBase`：

- 请求体不是 JSON，例如 multipart 上传或二进制流。
- 响应体不是 JSON，例如 Range 流或自定义下载响应。
- 操作不符合 CRUD，例如 webhook、批量命令或代理端点。

工厂不提供鉴权。按应用策略在挂载路由前添加认证与授权中间件；隐藏前端按钮不能替代服务端校验。

### `paginatedList(db, table, params)`

执行 offset 列表和 `count()` 查询。`PaginatedListParams` 包含 `page`、`limit`、可选 `where` 和可选 `orderBy: SQL[]`；省略排序时默认 `desc(id)`。返回 `{ items, total }`。

### `cursorList(db, table, params)`

执行基于 ID 的游标查询。`CursorListParams` 包含可选 `cursor`、`limit`、可选 `direction` 和可选 `where`。额外过滤条件与游标条件通过 AND 合并，返回 `{ items, nextCursor }`。

## 校验请求与处理错误

### 请求校验工具

下表列出可复用的校验 helper：

| Helper                               | 说明                                                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `paramId`                            | Hono 中间件，要求路径参数 `id` 通过 `z.uuid()`。                                                                   |
| `paramIdOrName`                      | Hono 中间件，接受 UUID 或任意非空的 `idOrName` 字符串。                                                            |
| `validJson(message?)`                | 创建 Zod string schema，只检查字符串能否被 `JSON.parse` 解析；返回值仍是原字符串。默认错误文案为 `JSON 格式无效`。 |
| `clampLimit(defaultLimit, maxLimit)` | 创建 limit 查询 schema；无效输入回退默认值，超过上限时钳制到上限。                                                 |

### `HttpErr(status, message)`

创建可识别的 HTTP 错误。把它 `throw` 到 Hono 错误处理流程中，由宿主注册的 `ErrorHandler` 转换为指定状态和 `{ status, error }` JSON。

### `ErrorHandler`

处理路由抛出的错误。宿主必须显式注册：

```ts
import { Hono } from "hono";
import { ErrorHandler } from "@geektr.cloud/acrux-server";

const app = new Hono();
app.onError(ErrorHandler);
```

错误响应遵循以下规则：

| 错误来源                   | 响应                                                                                    |
| -------------------------- | --------------------------------------------------------------------------------------- |
| `HttpErr(status, message)` | 指定 HTTP 状态，body 为 `{ status, error: message }`。                                  |
| 其他 `Error`               | 在服务端记录原始错误，返回 `500` 与 `{ status: 500, error: "Internal server error" }`。 |
| Zod validator 校验失败     | 校验器直接返回 `400` 与 `{ success: false, error: ZodError }`，不经过 `ErrorHandler`。  |

不要把所有 `400` 响应都假设为 `{ status, error }`。前端需要处理校验器的独立错误形状。

## 类型导出

下表列出包根的公共类型：

| 类型                  | 用途                                               |
| --------------------- | -------------------------------------------------- |
| `Db`                  | Drizzle D1 数据库类型。                            |
| `CrudTable`           | 带 `id` 列的 SQLite 表约束。                       |
| `CrudBaseOptions`     | 三个工厂共享的数据库、schema、404 与 hook 选项。   |
| `CrudOptions`         | cached 工厂的排序与序列化选项。                    |
| `PaginatedOptions`    | offset 工厂的筛选、排序、limit 与序列化选项。      |
| `CursorOptions`       | cursor 工厂的方向、筛选、limit 与序列化选项。      |
| `FilterWhere`         | 把筛选字符串翻译为 `SQL \| undefined` 的函数类型。 |
| `PaginatedListParams` | `paginatedList` 的页码、limit、过滤与排序参数。    |
| `CursorListParams`    | `cursorList` 的游标、limit、方向与过滤参数。       |

包根还导出本文介绍的 `crudBase`、三个路由工厂、两个列表 helper、`clampLimit`、`HttpErr`、`ErrorHandler`、两个参数校验中间件和 `validJson`。入口只有 `@geektr.cloud/acrux-server`，没有公共子路径入口。

## 下一步

要在 Vue 中调用这些端点并管理对应集合，参见 [core 集合参考](/packages/core#使用集合抽象)。要处理 Hono 非 2xx 响应和 `401` 拦截，参见 [core Hono 响应处理](/packages/core#处理-hono-响应)。
