import { and, desc, eq, inArray, like, or, type SQL } from "drizzle-orm";
import { db, schema } from "@server/db";
import { createPaginatedRoutes, HttpErr, paramId } from "@geektr.cloud/acrux-server";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import type { Memo } from "@server/db/schema";
import { kindOf } from "@server/core/attachments/schema";
import * as memoSchema from "./schema";
import type { MemoAttachmentView, MemoWithAttachments } from "./schema";

// 前端把 filter 序列化成 JSON {search?, typeId?}；这里反序列化并翻译成 WHERE。
const filterWhere = (filter: string): SQL | undefined => {
  if (!filter) return undefined;
  let parsed: { search?: string; typeId?: string };
  try {
    parsed = JSON.parse(filter) as { search?: string; typeId?: string };
  } catch {
    parsed = { search: filter };
  }

  const conds: (SQL | undefined)[] = [];
  if (parsed.search) {
    const kw = `%${parsed.search}%`;
    conds.push(or(like(schema.memos.title, kw), like(schema.memos.content, kw)));
  }
  if (parsed.typeId) conds.push(eq(schema.memos.typeId, parsed.typeId));

  const list = conds.filter(Boolean) as SQL[];
  return list.length ? and(...list) : undefined;
};

// 给一批 memo 富化 attachments：单次 join 查询拉全部关联，再按 memoId 归组。
const attachmentsByMemo = async (memoIds: string[]): Promise<Map<string, MemoAttachmentView[]>> => {
  const map = new Map<string, MemoAttachmentView[]>();
  if (!memoIds.length) return map;
  const rows = await db
    .select({
      memoId: schema.memoAttachments.memoId,
      attachment: schema.attachments,
    })
    .from(schema.memoAttachments)
    .innerJoin(schema.attachments, eq(schema.memoAttachments.attachmentId, schema.attachments.id))
    .where(inArray(schema.memoAttachments.memoId, memoIds))
    .orderBy(desc(schema.attachments.id));
  for (const { memoId, attachment } of rows) {
    const view: MemoAttachmentView = {
      type: kindOf(attachment.mime),
      url: `/api/attachments/${attachment.id}/preview`,
      name: attachment.filename,
    };
    const list = map.get(memoId);
    if (list) list.push(view);
    else map.set(memoId, [view]);
  }
  return map;
};

const withAttachments = async (memos: Memo[]): Promise<MemoWithAttachments[]> => {
  const map = await attachmentsByMemo(memos.map((m) => m.id));
  return memos.map((m) => ({ ...m, attachments: map.get(m.id) ?? [] }));
};

// memo ↔ attachment 关联子路由。与 memo CRUD body 解耦，避免污染分页 create/upsert。
const assocBody = z.object({ attachmentIds: z.array(z.uuid()) });

export const memoRoutes = createPaginatedRoutes({
  db,
  table: schema.memos,
  create: memoSchema.create.body,
  upsert: memoSchema.upsert.body,
  notFound: "Memo not found",
  orderBy: (t) => [desc(t.pinned), desc(t.createdAt)],
  filterWhere,
  serialize: withAttachments,
  beforeDelete: async (id, db) => {
    await db.delete(schema.memoAttachments).where(eq(schema.memoAttachments.memoId, id));
  },
})
  .get("/:id/attachments", paramId, async (c) => {
    const { id } = c.req.valid("param");
    const rows = await db
      .select({ attachment: schema.attachments })
      .from(schema.memoAttachments)
      .innerJoin(schema.attachments, eq(schema.memoAttachments.attachmentId, schema.attachments.id))
      .where(eq(schema.memoAttachments.memoId, id))
      .orderBy(desc(schema.attachments.id));
    return c.json(rows.map((r) => r.attachment));
  })
  .put("/:id/attachments", paramId, zValidator("json", assocBody), async (c) => {
    const { id } = c.req.valid("param");
    const { attachmentIds } = c.req.valid("json");

    const [memo] = await db.select().from(schema.memos).where(eq(schema.memos.id, id));
    if (!memo) throw HttpErr(404, "Memo not found");

    await db.delete(schema.memoAttachments).where(eq(schema.memoAttachments.memoId, id));
    if (attachmentIds.length) {
      await db
        .insert(schema.memoAttachments)
        .values(attachmentIds.map((attachmentId) => ({ memoId: id, attachmentId })));
    }

    const rows = attachmentIds.length
      ? await db.select().from(schema.attachments).where(inArray(schema.attachments.id, attachmentIds))
      : [];
    return c.json(rows);
  });
