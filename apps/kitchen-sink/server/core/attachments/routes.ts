import { Hono } from "hono";
import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { db, schema } from "@server/db";
import { cursorList, HttpErr, paramId, clampLimit } from "@geektr.cloud/acrux-server";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import type { Attachment } from "@server/db/schema";
import { MAX_SIZE, kindOf, upsert } from "./schema";

const kvKey = (id: string) => `attachment:${id}`;

// 解析 HTTP Range（仅支持单段 bytes=）。
// 返回 [start, end]（含端点）；无 Range 头返回 "none"；语法错误返回 "invalid"；越界（不可满足）返回 "unsatisfiable"。
type RangeResult = [number, number] | "none" | "invalid" | "unsatisfiable";
const parseRange = (header: string | undefined, size: number): RangeResult => {
  if (!header) return "none";
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m) return "invalid";
  const [, rawStart, rawEnd] = m;
  let start: number;
  let end: number;
  if (rawStart === "") {
    // 后缀形式 bytes=-N：最后 N 字节。
    if (rawEnd === "") return "invalid";
    const suffix = Number(rawEnd);
    if (suffix <= 0) return "unsatisfiable";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === "" ? size - 1 : Number(rawEnd);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end)) return "invalid";
  if (start > end) return "invalid";
  if (start >= size) return "unsatisfiable";
  return [start, Math.min(end, size - 1)];
};

// attachment 无可过滤字段，列表仅 cursor + limit。
const listQuery = z.object({
  cursor: z.string().optional(),
  limit: clampLimit(20, 100),
});

const findById = async (id: string): Promise<Attachment | undefined> => {
  const [row] = await db.select().from(schema.attachments).where(eq(schema.attachments.id, id));
  return row;
};

export const attachmentRoutes = new Hono()
  // cursor 分页浏览，前端 useCursorCollection 的服务端镜像。
  .get("/", zValidator("query", listQuery), async (c) => {
    const { cursor, limit } = c.req.valid("query");
    const result = await cursorList<Attachment>(db, schema.attachments, { cursor, limit, direction: "desc" });
    return c.json(result);
  })
  // multipart 上传：字节写 KV，元数据写 D1。超过 1MB 拒绝。
  .post("/upload", async (c) => {
    const body = await c.req.parseBody();
    const file = body["file"];
    if (!(file instanceof File)) throw HttpErr(400, "缺少文件字段 file");
    if (file.size > MAX_SIZE) throw HttpErr(413, `文件超过 ${MAX_SIZE} 字节上限`);

    const bytes = await file.arrayBuffer();
    const [row] = await db
      .insert(schema.attachments)
      .values({
        filename: file.name || "untitled",
        size: file.size,
        mime: file.type || "application/octet-stream",
      })
      .returning();
    if (!row) throw HttpErr(500, "写入元数据失败");

    // KV 与 D1 无法同事务：KV 写失败则回滚已插入的元数据行，避免产生「字节缺失」的悬挂记录。
    try {
      await env.kv.put(kvKey(row.id), bytes);
    } catch (e) {
      await db.delete(schema.attachments).where(eq(schema.attachments.id, row.id));
      throw HttpErr(500, `写入文件字节失败：${e instanceof Error ? e.message : String(e)}`);
    }
    return c.json(row);
  })
  .get("/:id", paramId, async (c) => {
    const row = await findById(c.req.valid("param").id);
    if (!row) throw HttpErr(404, "Attachment not found");
    return c.json(row);
  })
  // 字节流：从 KV 取出并按 mime 返回。
  .get("/:id/blob", paramId, async (c) => {
    const { id } = c.req.valid("param");
    const row = await findById(id);
    if (!row) throw HttpErr(404, "Attachment not found");
    const bytes = await env.kv.get(kvKey(id), "arrayBuffer");
    if (!bytes) throw HttpErr(404, "文件字节缺失");
    c.header("Content-Type", row.mime);
    c.header("Content-Disposition", `inline; filename="${encodeURIComponent(row.filename)}"`);
    return c.body(bytes);
  })
  // 预览：图片/音频内联返回并支持 Range（206 部分内容）；文档强制下载（attachment 头）。
  .get("/:id/preview", paramId, async (c) => {
    const { id } = c.req.valid("param");
    const row = await findById(id);
    if (!row) throw HttpErr(404, "Attachment not found");
    const bytes = await env.kv.get(kvKey(id), "arrayBuffer");
    if (!bytes) throw HttpErr(404, "文件字节缺失");

    const kind = kindOf(row.mime);
    const total = bytes.byteLength;
    const filename = encodeURIComponent(row.filename);

    // 文档：强制下载，不做 Range（浏览器直接保存）。
    if (kind === "document") {
      c.header("Content-Type", row.mime);
      c.header("Content-Disposition", `attachment; filename="${filename}"`);
      c.header("Content-Length", String(total));
      return c.body(bytes);
    }

    // 图片/音频：内联，支持 Range。
    c.header("Content-Type", row.mime);
    c.header("Content-Disposition", `inline; filename="${filename}"`);
    c.header("Accept-Ranges", "bytes");

    const range = parseRange(c.req.header("Range"), total);
    // 无 Range / 语法错误 → 返回完整 200（语法错误按 RFC 可忽略 Range 头）。
    if (range === "none" || range === "invalid") {
      c.header("Content-Length", String(total));
      return c.body(bytes);
    }
    // 不可满足 → 416，附 Content-Range: bytes */total。
    if (range === "unsatisfiable") {
      c.header("Content-Range", `bytes */${total}`);
      return c.body(null, 416);
    }

    const [start, end] = range;
    const slice = bytes.slice(start, end + 1);
    c.header("Content-Range", `bytes ${start}-${end}/${total}`);
    c.header("Content-Length", String(slice.byteLength));
    return c.body(slice, 206);
  })
  // 仅重命名（filename）。
  .put("/:id", paramId, zValidator("json", upsert.body), async (c) => {
    const { id } = c.req.valid("param");
    if (!(await findById(id))) throw HttpErr(404, "Attachment not found");
    const { filename } = c.req.valid("json");
    const [row] = await db
      .update(schema.attachments)
      .set({ filename })
      .where(eq(schema.attachments.id, id))
      .returning();
    return c.json(row as Attachment);
  })
  // 删除：清 D1 元数据 + KV 字节 + 关联行。
  .delete("/:id", paramId, async (c) => {
    const { id } = c.req.valid("param");
    const row = await findById(id);
    if (!row) throw HttpErr(404, "Attachment not found");
    await db.delete(schema.memoAttachments).where(eq(schema.memoAttachments.attachmentId, id));
    await db.delete(schema.attachments).where(eq(schema.attachments.id, id));
    await env.kv.delete(kvKey(id));
    return c.json(row);
  });
