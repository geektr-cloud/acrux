import { desc, type SQL, type InferSelectModel } from "drizzle-orm";
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { crudBase, type CrudBaseOptions, type CrudTable } from "./crud";
import { cursorList, paginatedList } from "./list";

/** 工厂内部统一窄化的表类型——与 crud.ts 一致，落到 Row 边界再还原。 */
type AnyTable = SQLiteTable & { id: SQLiteColumn };

/**
 * filter 翻译器：把前端传来的不透明 filter 字符串翻译成 drizzle WHERE 表达式。
 * 返回 undefined 表示不过滤。offset 工厂会同时应用到列表查询与 count。
 */
export type FilterWhere = (filter: string) => SQL | undefined;

// limit 校验：非数字/缺省 → defaultLimit；超过 maxLimit → 钳制到 maxLimit（而非回退默认）。
// 注意 .max().catch() 会把越界值「重置」为默认，所以这里用 .transform 做钳制。
export const clampLimit = (defaultLimit: number, maxLimit: number) =>
  z.coerce
    .number()
    .int()
    .min(1)
    .catch(defaultLimit)
    .transform((n) => Math.min(n, maxLimit));

// ── offset 分页 ────────────────────────────────────────────────────────────────
// 前端 usePaginatedCollection 的服务端镜像。
// GET /?page&limit&filter → { items: Row[], total: number }；offset = (page-1)*limit。

export interface PaginatedOptions<
  TTable extends CrudTable,
  TCreate extends object,
  TUpsert extends { id?: string },
  TOut extends object = InferSelectModel<TTable>,
> extends CrudBaseOptions<TTable, TCreate, TUpsert> {
  /** 列表排序，默认 `desc(id)`（≈ UUIDv7 创建顺序倒序）。 */
  orderBy?: (table: TTable) => SQL | SQL[];
  /** filter 字符串 → WHERE。不传则忽略 filter。 */
  filterWhere?: FilterWhere;
  /** 默认每页条数，limit 缺省/越界时回退到它。默认 20。 */
  defaultLimit?: number;
  /** 每页条数上限，超出则钳制。默认 100。 */
  maxLimit?: number;
  /**
   * 列表行后处理：批量接收 Row[]，返回富化 / 裁剪后的 Out[]。
   * 批量签名避免 N+1（如 memos 的 attachments join 必须 inArray 批量查）。
   * 默认 `(rows) => rows`。TOut 缺省 = Row；传 serialize 时 TypeScript 从回调推断 TOut。
   */
  serialize?: (rows: InferSelectModel<TTable>[]) => TOut[] | Promise<TOut[]>;
}

/**
 * 生成 offset 分页的 6-endpoint 路由，前端 `usePaginatedCollection` 的服务端镜像。
 *
 * `GET /?page&limit&filter` → `{ items, total }`，其余 5 端点同 `createCrudRoutes`。
 */
export const createPaginatedRoutes = <
  TTable extends CrudTable,
  TCreate extends object,
  TUpsert extends { id?: string },
  TOut extends object = InferSelectModel<TTable>,
>(
  opts: PaginatedOptions<TTable, TCreate, TUpsert, TOut>,
) => {
  type Row = InferSelectModel<TTable>;

  const { db, filterWhere } = opts;
  const table = opts.table as AnyTable;
  const serialize = (opts.serialize ?? ((rows) => rows)) as (rows: Row[]) => TOut[] | Promise<TOut[]>;
  const defaultLimit = opts.defaultLimit ?? 20;
  const maxLimit = opts.maxLimit ?? 100;
  const orderBy = (opts.orderBy ?? ((t) => desc(t.id))) as (t: AnyTable) => SQL | SQL[];
  const toOrderBy = (): SQL[] => {
    const r = orderBy(table);
    return Array.isArray(r) ? r : [r];
  };

  const query = z.object({
    page: z.coerce.number().int().min(1).catch(1),
    limit: clampLimit(defaultLimit, maxLimit),
    filter: z.string().catch(""),
  });

  return crudBase(opts).get("/", zValidator("query", query), async (c) => {
    const { page, limit, filter } = c.req.valid("query");
    const { items, total } = await paginatedList<Row>(db, table, {
      page,
      limit,
      where: filterWhere?.(filter),
      orderBy: toOrderBy(),
    });
    return c.json({ items: await serialize(items), total });
  });
};

// ── cursor 分页 ────────────────────────────────────────────────────────────────
// 前端 useCursorCollection 的服务端镜像。游标恒为 `id` 列（UUIDv7 单调，序 ≈ 创建序）。
// GET /?cursor&limit&filter → { items: Row[], nextCursor: string | null }。

export interface CursorOptions<
  TTable extends CrudTable,
  TCreate extends object,
  TUpsert extends { id?: string },
  TOut extends object = InferSelectModel<TTable>,
> extends CrudBaseOptions<TTable, TCreate, TUpsert> {
  /** 翻页方向：`desc`（默认，id 倒序、游标取 `id < cursor`）或 `asc`（`id > cursor`）。 */
  direction?: "asc" | "desc";
  /** filter 字符串 → WHERE。不传则忽略 filter。 */
  filterWhere?: FilterWhere;
  /** 默认每次拉取条数。默认 20。 */
  defaultLimit?: number;
  /** 每次拉取条数上限。默认 100。 */
  maxLimit?: number;
  /**
   * 列表行后处理：批量接收 Row[]，返回富化 / 裁剪后的 Out[]。
   * 批量签名避免 N+1（如 memos 的 attachments join 必须 inArray 批量查）。
   * 默认 `(rows) => rows`。TOut 缺省 = Row；传 serialize 时 TypeScript 从回调推断 TOut。
   */
  serialize?: (rows: InferSelectModel<TTable>[]) => TOut[] | Promise<TOut[]>;
}

/**
 * 生成 cursor 分页的 6-endpoint 路由，前端 `useCursorCollection` 的服务端镜像。
 *
 * `GET /?cursor&limit&filter` → `{ items, nextCursor }`，其余 5 端点同 `createCrudRoutes`。
 * 多取 1 行判断是否还有下一页：溢出则 `nextCursor` = 本页末行 id，否则 null。
 */
export const createCursorRoutes = <
  TTable extends CrudTable,
  TCreate extends object,
  TUpsert extends { id?: string },
  TOut extends object = InferSelectModel<TTable>,
>(
  opts: CursorOptions<TTable, TCreate, TUpsert, TOut>,
) => {
  type Row = InferSelectModel<TTable>;

  const { db, filterWhere } = opts;
  const table = opts.table as AnyTable;
  const serialize = (opts.serialize ?? ((rows) => rows)) as (rows: Row[]) => TOut[] | Promise<TOut[]>;
  const direction = opts.direction ?? "desc";
  const defaultLimit = opts.defaultLimit ?? 20;
  const maxLimit = opts.maxLimit ?? 100;

  const query = z.object({
    cursor: z.string().optional(),
    limit: clampLimit(defaultLimit, maxLimit),
    filter: z.string().catch(""),
  });

  return crudBase(opts).get("/", zValidator("query", query), async (c) => {
    const { cursor, limit, filter } = c.req.valid("query");
    const { items, nextCursor } = await cursorList<Row>(db, table, {
      cursor,
      limit,
      direction,
      where: filterWhere?.(filter),
    });
    return c.json({ items: await serialize(items), nextCursor });
  });
};
