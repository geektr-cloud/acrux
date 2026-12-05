import { attachment } from "@server/core/attachments";
import { useHonoApi, useCursorCollection, type CursorQuery } from "@geektr.cloud/acrux-core";
import { client, noteUnauthorized } from "@/utils/api";
import { defineStore } from "pinia";

// 字节上限 1MB，与服务端一致。
export const MAX_SIZE = 1024 * 1024;

export const useAttachmentStore = defineStore("attachments", () => {
  const base = useCursorCollection({
    newItem: attachment.newItem,
    fetchFn: useHonoApi(({ cursor, limit }: CursorQuery) =>
      client.api.attachments.$get({
        query: { cursor: cursor ?? undefined, limit: String(limit) },
      }),
    ),
    removeFn: useHonoApi((id: string) => client.api.attachments[":id"].$delete({ param: { id } })),
    // 仅重命名（filename）；新建通过 upload 完成，不走表单 upsert。
    upsertFn: useHonoApi((item: attachment.Attachment) =>
      client.api.attachments[":id"].$put({ param: { id: item.id }, json: { filename: item.filename } }),
    ),
    upsertSchema: attachment.upsert.body,
  });

  // multipart 上传；成功后从头重拉。
  const upload = async (file: File) => {
    if (file.size > MAX_SIZE) throw new Error(`文件超过 ${Math.round(MAX_SIZE / 1024)}KB 上限`);
    const res = await client.api.attachments.upload.$post({ form: { file } });
    if (!res.ok) {
      // 上传绕过 useHonoApi，自己处理 401：只清登录态，不跳页。
      if (res.status === 401) noteUnauthorized();
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? `上传失败 HTTP ${res.status}`);
    }
    await base.refresh();
    return res.json();
  };

  const blobUrl = (id: string) => `/api/attachments/${id}/blob`;
  const previewUrl = (id: string) => `/api/attachments/${id}/preview`;

  return { ...base, upload, blobUrl, previewUrl };
});
