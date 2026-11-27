import { Hono } from "hono";
import { eq, desc, type SQL, type InferSelectModel } from "drizzle-orm";
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import { zValidator } from "@hono/zod-validator";
import type { ZodType } from "zod";
import { HttpErr } from "./http-errors";
import { paramId } from "./validator";
import type { Db } from "./list";

/**
 * CRUD 工厂可作用的表：必须带 `id` 主键列。
 */
export type CrudTable = SQLiteTable & { id: SQLiteColumn };

/** 工厂内部统一窄化的表类型——精确表泛型会让 query builder 报错，落到 Row 边界再还原。 */
type AnyTable = SQLiteTable & { id: SQLiteColumn };

/**
 * 三个工厂（createCrudRoutes / createPaginatedRoutes / createCursorRoutes）共享的基础配置。
 * 三者仅 `GET /` 列表端点不同；其余 5 个写/读端点完全一致，由 `crudBase` 生成。
 * - `create` / `upsert` 为 zod body 校验器，来源于 `core/<entity>/schema.ts`。
 * - `db` 由调用方注入，工厂本身不 import `@server/db`，便于独立打包。
 */
export interface CrudBaseOptions<TTable extends CrudTable, TCreate extends object, TUpsert extends { id?: string }> {
  db: Db;
  table: TTable;
  create: ZodType<TCreate>;
  upsert: ZodType<TUpsert>;
  /** 404 文案，默认 "Not found"。 */
  notFound?: string;
  /**
   * 创建前钩子（POST / 与 PUT / 无 id 分支）。抛错即中止。
   * 返回 Partial<TCreate> 则浅合并入写库数据（如注入 token、tenantId）；返回 void 则不变。
   */
  beforeCreate?: (data: TCreate, db: Db) => Promise<Partial<TCreate> | void> | Partial<TCreate> | void;
  /** 创建后钩子。row 为刚写入的完整行。 */
  afterCreate?: (row: InferSelectModel<TTable>, db: Db) => Promise<void>;
  /**
   * 更新前钩子（PUT /:id 与 PUT / 带 id 分支）。抛错即中止。
   * 返回 Partial<TCreate> 则浅合并入写库数据；返回 void 则不变。
   */
  beforeUpdate?: (
    id: string,
    data: Partial<TCreate>,
    db: Db,
  ) => Promise<Partial<TCreate> | void> | Partial<TCreate> | void;
  /** 更新后钩子。row 为更新后的完整行。 */
  afterUpdate?: (row: InferSelectModel<TTable>, db: Db) => Promise<void>;
  /**
   * 删除前钩子：在删除目标行之前调用（行确认存在后），用于清理关联行 / 悬挂引用。
   * 抛错则中止删除。db 已注入，外键不强制时由此做应用层级联。
   */
  beforeDelete?: (id: string, db: Db) => Promise<void>;
  /** 删除后钩子。row 为被删除的完整行（DB returning 出来的）。 */
  afterDelete?: (row: InferSelectModel<TTable>, db: Db) => Promise<void>;
}

/**
 * 生成除 `GET /` 之外的 5 个共享端点，返回 Hono 链以便各列表工厂续接 `.get("/", …)`。
 *
 * `GET /:id` · `POST /` (create) · `PUT /` (upsert) · `PUT /:id` (update) · `DELETE /:id`
 *
 * 注意：保持链式调用（不要拆成多条 `app.get(...)`），否则 Hono 的 RPC 类型推断会丢失，
 * 前端 `hc<AppType>` 拿不到精确的端点类型。
 */
export const crudBase = <TTable extends CrudTable, TCreate extends object, TUpsert extends { id?: string }>(
  opts: CrudBaseOptions<TTable, TCreate, TUpsert>,
) => {
  type Row = InferSelectModel<TTable>;

  const { db, create, upsert } = opts;
  const table = opts.table as AnyTable;
  const notFound = opts.notFound ?? "Not found";
  const { beforeCreate, afterCreate, beforeUpdate, afterUpdate, beforeDelete, afterDelete } = opts;

  const findById = async (id: string): Promise<Row | undefined> => {
    const [row] = await db.select().from(table).where(eq(table.id, id));
    return row as Row | undefined;
  };

  return new Hono()
    .get("/:id", paramId, async (c) => {
      const row = await findById(c.req.valid("param").id);
      if (!row) throw HttpErr(404, notFound);
      return c.json(row);
    })
    .post("/", zValidator("json", create), async (c) => {
      const data = c.req.valid("json");
      const patch = beforeCreate ? await beforeCreate(data, db) : undefined;
      const merged = patch ? { ...data, ...patch } : data;
      const [row] = await db.insert(table).values(merged).returning();
      if (afterCreate) await afterCreate(row as Row, db);
      return c.json(row as Row);
    })
    .put("/", zValidator("json", upsert), async (c) => {
      const { id, ...data } = c.req.valid("json");
      if (id) {
        if (!(await findById(id))) throw HttpErr(404, notFound);
        const patch = beforeUpdate ? await beforeUpdate(id, data as unknown as Partial<TCreate>, db) : undefined;
        const merged = patch ? { ...data, ...patch } : data;
        const [row] = await db.update(table).set(merged).where(eq(table.id, id)).returning();
        if (afterUpdate) await afterUpdate(row as Row, db);
        return c.json(row as Row);
      }
      const patch = beforeCreate ? await beforeCreate(data as unknown as TCreate, db) : undefined;
      const merged = patch ? { ...data, ...patch } : data;
      const [row] = await db.insert(table).values(merged).returning();
      if (afterCreate) await afterCreate(row as Row, db);
      return c.json(row as Row);
    })
    .put("/:id", paramId, zValidator("json", create), async (c) => {
      const { id } = c.req.valid("param");
      if (!(await findById(id))) throw HttpErr(404, notFound);
      const data = c.req.valid("json");
      const patch = beforeUpdate ? await beforeUpdate(id, data, db) : undefined;
      const merged = patch ? { ...data, ...patch } : data;
      const [row] = await db.update(table).set(merged).where(eq(table.id, id)).returning();
      if (afterUpdate) await afterUpdate(row as Row, db);
      return c.json(row as Row);
    })
    .delete("/:id", paramId, async (c) => {
      const { id } = c.req.valid("param");
      if (!(await findById(id))) throw HttpErr(404, notFound);
      if (beforeDelete) await beforeDelete(id, db);
      const [row] = (await db.delete(table).where(eq(table.id, id)).returning()) as Row[];
      if (afterDelete) await afterDelete(row as Row, db);
      return c.json(row as Row);
    });
};

/**
 * createCrudRoutes 的配置项。在 base 之上加 `orderBy`（列表排序）。
 */
export interface CrudOptions<
  TTable extends CrudTable,
  TCreate extends object,
  TUpsert extends { id?: string },
  TOut extends object = InferSelectModel<TTable>,
> extends CrudBaseOptions<TTable, TCreate, TUpsert> {
  /** 列表排序，默认 `desc(id)`（≈ UUIDv7 创建顺序倒序）。返回单个或多个 SQL 排序表达式。 */
  orderBy?: (table: TTable) => SQL | SQL[];
  /**
   * 列表行后处理：批量接收 Row[]，返回富化 / 裁剪后的 Out[]。
   * 批量签名避免 N+1（如 memos 的 attachments join 必须 inArray 批量查）。
   * 默认 `(rows) => rows`。TOut 缺省 = Row；传 serialize 时 TypeScript 从回调推断 TOut。
   */
  serialize?: (rows: InferSelectModel<TTable>[]) => TOut[] | Promise<TOut[]>;
}

/**
 * 生成标准 6-endpoint CRUD 路由，前端 `useCachedCollection` 的服务端镜像。
 *
 * `GET /` · `GET /:id` · `POST /` (create) · `PUT /` (upsert) · `PUT /:id` (update) · `DELETE /:id`
 *
 * `GET /` 一次性返回全部行（内存集合场景）。需要分页时改用 `createPaginatedRoutes` / `createCursorRoutes`。
 */
export const createCrudRoutes = <
  TTable extends CrudTable,
  TCreate extends object,
  TUpsert extends { id?: string },
  TOut extends object = InferSelectModel<TTable>,
>(
  opts: CrudOptions<TTable, TCreate, TUpsert, TOut>,
) => {
  type Row = InferSelectModel<TTable>;

  const { db } = opts;
  const table = opts.table as AnyTable;
  const serialize = (opts.serialize ?? ((rows) => rows)) as (rows: Row[]) => TOut[] | Promise<TOut[]>;
  const orderBy = (opts.orderBy ?? ((t) => desc(t.id))) as (t: AnyTable) => SQL | SQL[];
  const toOrderBy = (): SQL[] => {
    const r = orderBy(table);
    return Array.isArray(r) ? r : [r];
  };

  return crudBase(opts).get("/", async (c) => {
    const rows = await db
      .select()
      .from(table)
      .orderBy(...toOrderBy());
    return c.json(await serialize(rows as Row[]));
  });
};
