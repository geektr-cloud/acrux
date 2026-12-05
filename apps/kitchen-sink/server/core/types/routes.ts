import { asc, eq } from "drizzle-orm";
import { db, schema } from "@server/db";
import { createCrudRoutes } from "@geektr.cloud/acrux-server";
import * as typeSchema from "./schema";

export const typeRoutes = createCrudRoutes({
  db,
  table: schema.types,
  create: typeSchema.create.body,
  upsert: typeSchema.upsert.body,
  notFound: "Type not found",
  orderBy: (t) => [asc(t.name)],
  // 删除分类前，把引用它的 memo.typeId 置空（schema 注明由应用层处理悬挂引用）。
  beforeDelete: async (id, db) => {
    await db.update(schema.memos).set({ typeId: null }).where(eq(schema.memos.typeId, id));
  },
});
