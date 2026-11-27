import { sqliteTable, text, integer, primaryKey, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";

// ISO-8601 timestamp from SQLite (e.g. 2026-06-16T07:44:08.123Z)
const now = sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`;

export const types = sqliteTable("Type", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => uuidv7()),
  name: text("name").notNull().default(""),
  color: text("color").notNull().default(""),
  createdAt: text("createdAt").notNull().default(now),
  updatedAt: text("updatedAt")
    .notNull()
    .default(now)
    .$onUpdate(() => now),
});

export type Type = typeof types.$inferSelect;
export type NewType = typeof types.$inferInsert;

export const memos = sqliteTable("Memo", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => uuidv7()),
  title: text("title").notNull().default(""),
  content: text("content").notNull().default(""),
  link: text("link").notNull().default(""),
  // 0..1 分类：null = 未分类。不加外键约束（SQLite/D1 默认不强制），删除 type 时由应用层处理悬挂引用。
  typeId: text("typeId"),
  // 任意 JSON 值，可为 null（未填）。drizzle 的 json 模式会把 JS null 映射成 SQL NULL，
  // 故列必须 nullable——否则 metadata:null 触发 NOT NULL 约束。
  metadata: text("metadata", { mode: "json" }).$type<unknown>(),
  tags: text("tags", { mode: "json" })
    .notNull()
    .default(sql`'[]'`)
    .$type<string[]>(),
  pinned: integer("pinned", { mode: "boolean" }).notNull().default(false),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
  createdAt: text("createdAt").notNull().default(now),
  updatedAt: text("updatedAt")
    .notNull()
    .default(now)
    .$onUpdate(() => now),
});

export type Memo = typeof memos.$inferSelect;
export type NewMemo = typeof memos.$inferInsert;

// 附件元数据。字节存 KV（key `attachment:<id>`），此表只存元信息。
export const attachments = sqliteTable("Attachment", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => uuidv7()),
  filename: text("filename").notNull().default(""),
  size: integer("size").notNull().default(0),
  mime: text("mime").notNull().default("application/octet-stream"),
  createdAt: text("createdAt").notNull().default(now),
  updatedAt: text("updatedAt")
    .notNull()
    .default(now)
    .$onUpdate(() => now),
});

export type Attachment = typeof attachments.$inferSelect;
export type NewAttachment = typeof attachments.$inferInsert;

// memo ↔ attachment 多对多关联。附件可不属于任何 memo（无对应行）。
export const memoAttachments = sqliteTable(
  "MemoAttachment",
  {
    memoId: text("memoId").notNull(),
    attachmentId: text("attachmentId").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.memoId, t.attachmentId] }),
    // 复合主键覆盖 WHERE memoId=…；按 attachmentId 的 join / 删除（富化、附件删除）需独立索引避免全表扫。
    index("MemoAttachment_attachmentId_idx").on(t.attachmentId),
  ],
);

export type MemoAttachment = typeof memoAttachments.$inferSelect;
export type NewMemoAttachment = typeof memoAttachments.$inferInsert;
