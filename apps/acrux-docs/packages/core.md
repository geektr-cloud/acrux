# @geektr.cloud/acrux-core

本参考面向在 Vue 应用中管理异步请求、表单校验和实体集合的开发者。你可以在这里核对公共函数、返回元组、刷新策略和类型导出。本页不介绍服务端路由或 UI 组件；相关内容见 [server 参考](/packages/server)和[组件参考](/components/)。

`@geektr.cloud/acrux-core` 提供异步状态、Hono 响应适配、Standard Schema 校验，以及 cached、paginated、cursor 三种集合。集合工厂返回一组 hook；具体列表、详情和写操作 hook 使用元组返回状态与命令。

按任务跳转：

- [管理异步状态](#管理异步状态)或[处理 Hono 响应](#处理-hono-响应)。
- [校验表单](#校验表单)。
- [使用集合抽象](#使用集合抽象)或[读取与修改集合条目](#读取与修改集合条目)。
- [查找类型导出](#类型导出)。

## 安装 core

在 Vue 项目中运行以下命令：

```bash
pnpm add @geektr.cloud/acrux-core @vueuse/core @standard-schema/spec
```

core 是 source-only 包，`exports` 直接指向 TypeScript 源码。宿主构建工具必须能够编译依赖中的 TypeScript；不要为包添加构建步骤或查找 `dist` 入口。

包要求 Vue `^3.5.0`、VueUse `^15.0.0` 和 Standard Schema `^1.0.0`。如果要使用 Hono 响应适配，再安装可选 peer dependency：

```bash
pnpm add hono
```

第一个可运行组件见[快速开始](/guide/getting-started)。

## 管理异步状态

### `useAsyncState(promise, initialState, options?)`

包装一个返回 Promise 的函数，并返回数据、异步状态和手动执行命令：

```ts
const [state, status, execute] = useAsyncState(fetchData, initialData, options);
```

返回元组包含以下三项：

| 位置      | 类型                  | 说明                               |
| --------- | --------------------- | ---------------------------------- |
| `state`   | `Ref<Data>`           | 最近一次成功执行写入的数据。       |
| `status`  | `AsyncStatus`         | 响应式 `{ loading, error }` 状态。 |
| `execute` | `() => Promise<void>` | 执行请求的命令。                   |

包装层的默认行为如下：

- 使用 `shallow: true` 和 `immediate: false`，裸调用不会自动执行请求。
- 传入 `{ immediate: true }` 或调用 `execute` 开始请求。
- 请求失败写入 `status.error`，`execute` 不会以该错误拒绝 Promise。
- 其他选项继承 VueUse 的 `UseAsyncStateOptions`。

以下示例在组件创建时加载数据：

```ts
import { useAsyncState } from "@geektr.cloud/acrux-core";

const fetchProfile = async () => ({ name: "Acrux" });
const [profile, status, reload] = useAsyncState(fetchProfile, { name: "" }, { immediate: true });
```

## 处理 Hono 响应

### `useHonoApi(api, transform?)`

把 Hono RPC 调用包装为保留原参数的异步函数。成功时返回响应 JSON，或返回 `transform(dto)` 的结果；非 2xx 响应抛出 `HonoApiError`。返回类型排除 Hono 校验器产生的 `400` 响应分支，避免成功 DTO 被校验错误类型污染。

以下示例假设应用已经创建类型安全的 Hono client：

```ts
import { useHonoApi } from "@geektr.cloud/acrux-core";
import { client } from "@/utils/api";

const fetchTypes = useHonoApi(() => client.api.types.$get());
const types = await fetchTypes();
```

`@/utils/api` 是应用自己的模块，不是 core 的导出。实际项目还需要从 Hono 应用类型创建 `client`。

### `useResponse(response, transform?)`

解析一个 Hono JSON 响应。非 2xx 时读取响应体中的 `{ error }` 并抛出 `HonoApiError`；响应体不可用或没有 `error` 时，错误消息采用 `HTTP 500` 这样的状态回退文本。成功时把解析后的 JSON 交给 `transform`。

### `HonoApiError`

表示非 2xx 响应或被响应拦截器中止的请求。`status: number` 保存 HTTP 状态码，`message` 保存服务端错误或状态回退文本。

### `setResponseInterceptor(interceptor?)`

注册模块级共享的响应拦截器；传入 `undefined` 可清除。拦截器在 `response.ok` 判断之前接收 `{ ok, status }`：

- 返回 `true` 时，`useResponse` 抛出 `HonoApiError`，不再读取响应体。
- 返回 `false` 或 `undefined` 时，继续默认响应处理。

拦截器适合统一处理 `401` 等跨请求状态。core 不耦合路由器或认证 store，具体副作用由应用实现。

## 校验表单

### `useValidation(form, schema)`

使用任意 Standard Schema 实现校验响应式表单，并返回以下方法：

| 方法                 | 说明                                                                                          |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `validate()`         | 校验整个表单，清除字段忽略状态，并返回 `Promise<boolean>`。外部注入的错误也使结果为 `false`。 |
| `errors(key)`        | 返回指定字段当前可见的 issue 数组。                                                           |
| `useErrors(key)`     | 返回指定字段 issue 数组的 `ComputedRef`。                                                     |
| `valid(key)`         | 检查指定字段当前是否没有可见 issue。                                                          |
| `ingore(key)`        | 暂时忽略指定字段的 issue，适用于用户开始修正字段时。                                          |
| `set(key, messages)` | 注入 schema 之外的错误；传空数组或 `undefined` 清除该字段的外部错误。                         |

`ingore` 是公共 API 的实际拼写。初次调用 `useValidation` 时，表单已有字段都处于忽略状态，因此提交前调用 `validate()` 才会显示第一轮 schema 错误。schema 校验自身抛错时，`validate()` 在控制台记录错误并返回 `false`。

以下示例使用 Zod 作为 Standard Schema 实现。先安装 Zod：

```bash
pnpm add zod
```

然后创建表单与校验 helper：

```ts
import { reactive } from "vue";
import { z } from "zod";
import { useValidation } from "@geektr.cloud/acrux-core";

const form = reactive({ name: "" });
const issues = useValidation(form, z.object({ name: z.string().min(1, "请输入名称") }));

const valid = await issues.validate();
if (!valid) console.log(issues.errors("name"));

// 用户开始编辑时，暂时隐藏该字段的现有错误。
issues.ingore("name");
```

这个空名称示例中，`validate()` 返回 `false`，`errors("name")` 返回包含“请输入名称”的 issue。调用 `ingore("name")` 后，该字段的错误暂时从可见结果中隐藏。

## 使用集合抽象

三种集合共享实体读取、创建或更新（upsert）和删除 hook，但列表响应与写后刷新策略不同。服务端对应关系如下：

| 前端工厂                 | 服务端工厂              | 列表响应                | 写后策略             |
| ------------------------ | ----------------------- | ----------------------- | -------------------- |
| `useCachedCollection`    | `createCrudRoutes`      | `Row[]`                 | 更新内存中的缓存。   |
| `usePaginatedCollection` | `createPaginatedRoutes` | `{ items, total }`      | 重拉当前页。         |
| `useCursorCollection`    | `createCursorRoutes`    | `{ items, nextCursor }` | 清空游标并重拉首屏。 |

三种工厂都要求实体包含 `id: string`，并共享以下选项：

| 选项           | 类型                         | 说明                                  |
| -------------- | ---------------------------- | ------------------------------------- |
| `newItem`      | `() => T`                    | 为新建表单生成初始实体。              |
| `removeFn`     | `(id: string) => Promise<T>` | 删除实体并返回服务端结果。            |
| `upsertFn`     | `(item) => Promise<T>`       | 创建或更新实体并返回服务端结果。      |
| `upsertSchema` | `StandardSchemaV1`           | 校验 upsert 表单。                    |
| `fetchFn`      | 因集合形态而异               | 获取全集、offset 页面或 cursor 页面。 |

所有工厂都返回 `useAll`、`useItem`、`useRemoval` 和 `useUpsert`，并额外暴露对应集合的刷新命令与状态。条目 hook 的元组形状见[读取与修改集合条目](#读取与修改集合条目)。

### `useCachedCollection(options)`

创建立即拉取全集的内存集合。除共享选项外，它还支持：

- `maxAge: number`：必填的缓存有效期，单位为毫秒。
- `sortFn`：可选排序函数，默认按 `id.localeCompare` 排序。
- `resolveFn`：可选异步转换函数，在 upsert 成功后转换返回实体。

`useAll()` 返回 `[items, status, reload]`。缓存按以下规则刷新：

- 每次调用集合的 `use*` hook 都执行一次过期检查。
- 缓存超过 `maxAge` 且没有请求进行中时触发 `reload`。
- 传入 `Infinity` 关闭基于时间的自动重拉。

upsert 和删除成功后直接更新内存，不重新请求全集。`refreshIfStale(maxAge?)` 可手动执行同一过期检查。

### `usePaginatedCollection(options)`

创建由 `page`、`limit` 和 `filter` 驱动的 offset 分页集合。`fetchFn` 接收以下查询并返回页面：

```ts
type PaginatedQuery = {
  page: number;
  limit: number;
  filter: string;
};

type PaginatedPage<T> = {
  items: T[];
  total: number;
};
```

默认查询状态为 `page = 1`、`limit = 20`、`filter = ""`，可通过同名选项注入外部 `Ref`。列表按以下规则刷新：

- 修改页码或每页条数会自动重拉。
- `debounce > 0` 时，筛选字符串变化会在指定毫秒数后回到第一页并重拉。
- 默认 `debounce = 0`，筛选变化只保留在状态中，需要手动刷新。

`useAll()` 返回 `[items, status, reload, page]`。`page` 提供 `pages`、`hasPrev`、`hasNext` 和 `go(page)`；`go` 把目标页码限制在有效范围内。集合还暴露 `reload`、`page`、`filter` 和 `seed(item)`。`seed` 只给详情和表单提供页外实体副本，不向当前列表插入条目。

### `useCursorCollection(options)`

创建可追加下一页的 cursor 集合。`fetchFn` 接收以下查询并返回页面：

```ts
type CursorQuery = {
  cursor: string | null;
  limit: number;
  filter: string;
};

type CursorPage<T> = {
  items: T[];
  nextCursor: string | null;
};
```

默认状态为 `cursor = null`、`limit = 20`、`filter = ""`。`useAll()` 返回 `[items, status, refresh, cursor]`：

- `cursor.next()` 追加下一页；没有后续游标或请求进行中时不执行。
- `refresh()` 替换为首屏结果。
- 修改 `limit` 也会从头重拉。

`debounce > 0` 时，筛选字符串变化会按指定毫秒数防抖并从头重拉；默认 `0` 表示只手动调用 `refresh`。集合还暴露 `refresh`、`cursor` 和 `filter`。

### 读取与修改集合条目

三种集合使用相同的条目 hook。以下代码展示元组形状，省略 import：

```ts
const [item, itemStatus, reloadItem] = useItem(idRef);
const [form, issues, saveStatus, save, source] = useUpsert(idRef);
const [removeStatus, remove, removeSource] = useRemoval(idRef);
```

`idRef` 是 `Ref<string | undefined>`。`useUpsert` 把现有条目的深拷贝或 `newItem()` 作为表单；编辑表单不会直接修改列表。`save` 只执行 `upsertFn`，不会隐式调用 `issues.validate()`。提交前自行校验，或把 `issues.validate` 交给 `FormShell` 的 `validate` prop。

以下示例把 cached 集合封装为 Pinia setup store：

```ts
import { defineStore } from "pinia";
import { useCachedCollection, useHonoApi } from "@geektr.cloud/acrux-core";
import { client } from "@/utils/api";
import { type } from "@server/core/types";

export const useTypeStore = defineStore("types", () =>
  useCachedCollection({
    newItem: type.newItem,
    maxAge: 30_000,
    fetchFn: useHonoApi(() => client.api.types.$get()),
    removeFn: useHonoApi((id: string) => client.api.types[":id"].$delete({ param: { id } })),
    upsertFn: useHonoApi((json: type.Type) => client.api.types.$put({ json })),
    upsertSchema: type.upsert.body,
  }),
);
```

示例中的 `client` 与 `@server/core/types` 是应用自己的 Hono client 和 client-safe 实体 barrel。不要在浏览器代码中值导入服务端路由或数据库模块。

## 使用底层复制工具

以下函数也从包根导出，主要用于构建集合并保存可编辑副本：

| 函数                                  | 说明                                                                                          |
| ------------------------------------- | --------------------------------------------------------------------------------------------- |
| `deepCopy(value)`                     | 先尝试 JSON 序列化复制，失败后使用 `structuredClone`。JSON 路径不会保留所有 JavaScript 类型。 |
| `useClonedRef(source)`                | 返回随源 `Ref` 变化的深拷贝 `Ref`。                                                           |
| `useClonedReactive(source, newValue)` | 返回响应式深拷贝；源有值时同步源，初始无值时使用 `newValue()`。                               |

## 类型导出

下表按功能列出包根的类型导出：

| 分类        | 类型                         | 用途                                             |
| ----------- | ---------------------------- | ------------------------------------------------ |
| 异步状态    | `AsyncStatus`                | 响应式 `{ loading, error }`。                    |
| 异步状态    | `AsyncState<T>`              | `[state, status, execute]` 元组。                |
| Hono        | `ResponseInterceptor`        | 响应拦截器函数类型。                             |
| 校验        | `Issues`                     | 只读 Standard Schema issue 数组或 `undefined`。  |
| 校验        | `UseValidation`              | `useValidation` 的返回类型。                     |
| 实体        | `BaseId`                     | 实体主键类型，别名为 `string`。                  |
| 实体        | `BaseData`                   | 含 `id: BaseId` 的基础实体。                     |
| cached 集合 | `CachedCollectionOptions`    | cached 集合选项。                                |
| offset 分页 | `Pagination`                 | 页码、总数、派生页信息与 `go()`。                |
| offset 分页 | `AsyncPaginatedList<T>`      | 带 `Pagination` 的异步列表元组。                 |
| offset 分页 | `PaginatedQuery`             | `page`、`limit` 与 `filter` 查询。               |
| offset 分页 | `PaginatedPage<T>`           | `items` 与 `total` 响应。                        |
| offset 分页 | `PaginatedCollectionOptions` | paginated 集合选项。                             |
| cursor 分页 | `Cursor`                     | 下一游标、每页条数、`hasMore` 与 `next()`。      |
| cursor 分页 | `AsyncCursorList<T>`         | 带 `Cursor` 的异步列表元组。                     |
| cursor 分页 | `CursorQuery`                | `cursor`、`limit` 与 `filter` 查询。             |
| cursor 分页 | `CursorPage<T>`              | `items` 与 `nextCursor` 响应。                   |
| cursor 分页 | `CursorCollectionOptions`    | cursor 集合选项。                                |
| 删除        | `Removal<T>`                 | `[status, remove, source]` 元组。                |
| 删除        | `UseRemoval<T>`              | 从实体 ID ref 创建删除元组的函数类型。           |
| upsert      | `Upsert<T>`                  | `[form, issues, status, execute, source]` 元组。 |
| upsert      | `UseUpsert<T>`               | 从实体 ID ref 创建 upsert 元组的函数类型。       |

`StandardSchemaV1` 不从 core 重新导出。需要直接引用该类型时，从 `@standard-schema/spec` 导入。

## 下一步

要创建对应的服务端端点并配置生命周期 hook，参见 [server 参考](/packages/server)。要把集合元组接入删除按钮、表单和页面状态，参见 [Actions 组件](/components/actions/form-shell)和 [Page 组件](/components/page/page-entry)。
