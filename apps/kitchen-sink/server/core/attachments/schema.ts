import { z } from "zod";
import { type Equals, assert } from "tsafe";
import type { Attachment } from "@server/db/schema";

// ── field definitions ─────────────────────────────────────────────────────────

const id = z.uuid();
const filename = z.string();
const size = z.number().int();
const mime = z.string();
const createdAt = z.string();
const updatedAt = z.string();

// ── base schema ───────────────────────────────────────────────────────────────

export const attachment = z.object({ id, filename, size, mime, createdAt, updatedAt });
assert<Equals<z.infer<typeof attachment>, Attachment>>();
export type { Attachment };

export const newItem = (): Attachment => ({
  id: "",
  filename: "",
  size: 0,
  mime: "application/octet-stream",
  createdAt: "",
  updatedAt: "",
});

// 字节上限 1MB（字节数）。
export const MAX_SIZE = 1024 * 1024;

// ── 类型识别（基于 mime） ───────────────────────────────────────────────────────
// 三类：图片 / 音频 / 文档（其余一律归为文档）。纯派生，不落库——mime 是唯一真相。

export type AttachmentKind = "image" | "audio" | "document";

export const kindOf = (mime: string): AttachmentKind => {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  return "document";
};

export const kindLabel: Record<AttachmentKind, string> = {
  image: "图片",
  audio: "音频",
  document: "文档",
};

// ── api schemas ───────────────────────────────────────────────────────────────

// 字节经 multipart 上传，create body 不含元数据（服务端从文件推导）。
// upsert 仅允许改文件名（重命名）。
export const upsert = {
  body: attachment.extend({ id: z.union([id, z.literal("")]).optional() }).omit({
    size: true,
    mime: true,
    createdAt: true,
    updatedAt: true,
  }),
};
