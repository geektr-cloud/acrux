import { z } from "zod";
import { type Equals, assert } from "tsafe";
import type { Memo } from "@server/db/schema";
import type { AttachmentKind } from "@server/core/attachments/schema";

// ── field definitions ─────────────────────────────────────────────────────────

const id = z.uuid();
const title = z.string();
const content = z.string();
const link = z.string();
// 0..1 分类：null = 未分类。
const typeId = z.uuid().nullable();
// `z.json()` validates any JSON value at runtime; its static type is the deeply
// recursive JSON union, which both breaks the `assert<Equals>` (drizzle types the
// column `unknown`) and blows up Hono's RPC type inference — so pin it to `unknown`.
const metadata = z.json() as unknown as z.ZodType<unknown>;
const tags = z.array(z.string());
const pinned = z.boolean();
const archived = z.boolean();
const createdAt = z.string();
const updatedAt = z.string();

// ── base schema ───────────────────────────────────────────────────────────────

export const memo = z.object({
  id,
  title,
  content,
  link,
  typeId,
  metadata,
  tags,
  pinned,
  archived,
  createdAt,
  updatedAt,
});
assert<Equals<z.infer<typeof memo>, Memo>>();
export type { Memo };

// 列表/详情返回里随 memo 附带的附件视图：{ type, url, name }。
// type 由 mime 派生（图片/音频/文档），url 指向预览端点，name 为文件名。
export type MemoAttachmentView = { type: AttachmentKind; url: string; name: string };

// memo 接口返回的富化形态：基础 memo + attachments 数组。
export type MemoWithAttachments = Memo & { attachments: MemoAttachmentView[] };

export const newItem = (): Memo => ({
  id: "",
  title: "",
  content: "",
  link: "",
  typeId: null,
  metadata: null,
  tags: [],
  pinned: false,
  archived: false,
  createdAt: "",
  updatedAt: "",
});

// ── api schemas ───────────────────────────────────────────────────────────────

export const create = {
  body: memo.omit({ id: true, createdAt: true, updatedAt: true }),
};

export const upsert = {
  body: memo.extend({ id: z.union([id, z.literal("")]).optional() }).omit({ createdAt: true, updatedAt: true }),
};
