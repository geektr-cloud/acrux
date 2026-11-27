import { and, asc, count, desc, gt, lt, type SQL } from "drizzle-orm";
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import type { DrizzleD1Database } from "drizzle-orm/d1";

export type Db = DrizzleD1Database<Record<string, unknown>>;

/** query builder 在精确表泛型上会报错，统一窄化到这个基底，调用方在边界还原 Row。 */
type AnyTable = SQLiteTable & { id: SQLiteColumn };

const mergeWhere = (conds: (SQL | undefined)[]): SQL | undefined => {
  const list = conds.filter(Boolean) as SQL[];
  return list.length ? and(...list) : undefined;
};

// ── offset 分页查询 ─────────────────────────────────────────────────────────────
// 工厂与手写路由共用：一次查当前页 + 一次 count（同 where）。

export interface PaginatedListParams {
  page: number;
  limit: number;
  /** 已翻译好的 WHERE，同时作用于列表与 count。 */
  where?: SQL;
  /** 排序表达式，默认 desc(id)。 */
  orderBy?: SQL[];
}

export const paginatedList = async <Row>(
  db: Db,
  table: AnyTable,
  { page, limit, where, orderBy }: PaginatedListParams,
): Promise<{ items: Row[]; total: number }> => {
  const order = orderBy?.length ? orderBy : [desc(table.id)];
  const rows = await db
    .select()
    .from(table)
    .where(where)
    .orderBy(...order)
    .limit(limit)
    .offset((page - 1) * limit);

  const [agg] = await db.select({ value: count() }).from(table).where(where);
  return { items: rows as Row[], total: agg?.value ?? 0 };
};

// ── cursor 分页查询 ─────────────────────────────────────────────────────────────
// 游标恒为 id 列：多取 1 行探测下一页，溢出则 nextCursor = 本页末行 id。

export interface CursorListParams {
  cursor?: string;
  limit: number;
  /** desc（默认，id 倒序、游标 `id < cursor`）或 asc（`id > cursor`）。 */
  direction?: "asc" | "desc";
  /** 额外的过滤条件（与游标条件 AND）。 */
  where?: SQL;
}

export const cursorList = async <Row>(
  db: Db,
  table: AnyTable,
  { cursor, limit, direction = "desc", where }: CursorListParams,
): Promise<{ items: Row[]; nextCursor: string | null }> => {
  // 方向同时驱动排序与游标比较，二者必须一致。
  const orderExpr = direction === "desc" ? desc(table.id) : asc(table.id);
  const cursorCond = cursor ? (direction === "desc" ? lt(table.id, cursor) : gt(table.id, cursor)) : undefined;

  const rows = (await db
    .select()
    .from(table)
    .where(mergeWhere([where, cursorCond]))
    .orderBy(orderExpr)
    .limit(limit + 1)) as Row[];

  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items.at(-1) as (Row & { id: string }) | undefined;
  return { items, nextCursor: hasMore && last ? last.id : null };
};
