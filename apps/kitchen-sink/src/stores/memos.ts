import { memo } from "@server/core/memos";
import { useHonoApi, usePaginatedCollection, type PaginatedQuery } from "@geektr.cloud/acrux-core";
import { client } from "@/utils/api";
import { defineStore } from "pinia";

export const useMemoStore = defineStore("memos", () =>
  usePaginatedCollection({
    newItem: memo.newItem,
    // filter 在前端序列化为 JSON {search?, typeId?}，由服务端 filterWhere 反序列化。
    fetchFn: useHonoApi(({ page, limit, filter }: PaginatedQuery) =>
      client.api.memos.$get({ query: { page: String(page), limit: String(limit), filter } }),
    ),
    removeFn: useHonoApi((id: string) => client.api.memos[":id"].$delete({ param: { id } })),
    upsertFn: useHonoApi((json: memo.Memo) => client.api.memos.$put({ json })),
    upsertSchema: memo.upsert.body,
    debounce: 300,
  }),
);
