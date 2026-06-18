import { type AsyncState, useAsyncState } from "./async";
import { useValidation } from "./issues";
import { useClonedReactive } from "./utils";
import type { BaseData, BaseId, Removal, Upsert } from "./base";
import type { StandardSchemaV1 } from "@standard-schema/spec";
import { type Ref, computed, ref } from "vue";

export type CachedCollectionOptions<T extends BaseData, VariantT extends T = T> = {
  newItem: () => T;
  fetchFn: () => Promise<VariantT[]>;
  sortFn?: (a: VariantT, b: VariantT) => number;
  resolveFn?: (item: T) => Promise<VariantT>;
  removeFn: (id: BaseId) => Promise<T>;
  upsertFn: (item: VariantT) => Promise<T>;
  upsertSchema: StandardSchemaV1;
};

export const useCachedCollection = <T extends BaseData, VariantT extends T = T>(
  opts: CachedCollectionOptions<T, VariantT>,
) => {
  const sortFn = opts.sortFn ?? ((a, b) => a.id.localeCompare(b.id));
  const resolveFn = opts.resolveFn ?? ((item) => item as VariantT);

  // 最近一次成功拉取的时间戳（首屏与每次 reload 成功后更新）。
  const lastFetched = ref(0);
  const [items, status, reload] = useAsyncState(opts.fetchFn, [], {
    immediate: true,
    onSuccess: () => (lastFetched.value = Date.now()),
  });
  const sorted = computed(() => items.value.sort(sortFn));

  /**
   * 按需刷新：数据距上次成功拉取超过 maxAge(毫秒) 时才重新 reload，否则跳过。
   * 走正常 reload 流程，status.loading 照常显示。
   */
  const refreshIfStale = async (maxAge: number) => {
    if (Date.now() - lastFetched.value > maxAge) await reload();
  };

  const _upsert = async (item: VariantT) => {
    const index = items.value.findIndex((i) => i.id === item.id);
    if (index !== -1) {
      items.value[index] = item;
    } else {
      items.value.push(item);
    }
    items.value = items.value.slice();
  };

  const _remove = (id: BaseId) => {
    const index = items.value.findIndex((i) => i.id === id);
    if (index !== -1) {
      items.value.splice(index, 1);
    }
    items.value = items.value.slice();
  };

  const useAll = (): AsyncState<VariantT[]> => [sorted, status, reload];

  const useItem = (id: Ref<BaseId | undefined>): AsyncState<VariantT | undefined> => [
    computed(() => (id.value ? items.value.find((i) => i.id === id.value) : undefined)),
    status,
    reload,
  ];

  const useRemoval = (id: Ref<BaseId | undefined>): Removal<T> => {
    const itemAs = useItem(id);
    const fn = () => (id.value ? opts.removeFn(id.value) : Promise.reject(new Error("id is required")));
    const [, rmStatus, rmExecute] = useAsyncState<T | undefined>(fn, undefined, {
      onSuccess: (r) => r && _remove(r.id),
    });

    return [rmStatus, rmExecute, itemAs];
  };

  const useUpsert = (id: Ref<BaseId | undefined>): Upsert<T> => {
    const itemAs = useItem(id);
    const form = useClonedReactive(itemAs[0], opts.newItem);
    const issues = useValidation(form, opts.upsertSchema);
    const [, upsertStatus, upsertExecute] = useAsyncState<T | undefined>(
      () => opts.upsertFn(form as VariantT),
      undefined,
      {
        onSuccess: async (r) => r && _upsert(await resolveFn(r)),
      },
    );
    return [form, issues, upsertStatus, upsertExecute, itemAs];
  };

  return {
    useAll,
    useItem,
    useRemoval,
    useUpsert,
    /** 距上次成功拉取超过 maxAge(ms) 则重新 reload（loading 照常显示）。 */
    refreshIfStale,
  };
};
