import { type } from "@server/core/types";
import { useHonoApi, useCachedCollection } from "@geektr.cloud/acrux-core";
import { client } from "@/utils/api";
import { defineStore } from "pinia";

export const useTypeStore = defineStore("types", () =>
  useCachedCollection({
    newItem: type.newItem,
    maxAge: 30_000,
    fetchFn: useHonoApi(() => client.api.types.$get()),
    removeFn: useHonoApi((id: string) => client.api.types[":id"].$delete({ param: { id } })),
    upsertFn: useHonoApi((json: type.Type) => client.api.types.$put({ json })),
    upsertSchema: type.upsert.body,
  }),
);
