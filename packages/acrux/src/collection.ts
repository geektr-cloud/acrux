import { type Ref, computed, reactive, ref, watch } from "vue";
import { watchDebounced } from "@vueuse/core";
import { type AsyncState, useAsyncState } from "./async";
import { useValidation } from "./issues";
import { useClonedReactive } from "./utils";
import type {
  AsyncCursorList,
  AsyncPaginatedList,
  BaseData,
  BaseId,
  Cursor,
  Pagination,
  Removal,
  Upsert,
} from "./base";
import type { StandardSchemaV1 } from "@standard-schema/spec";

// ── 缓存集合（字典表场景）────────────────────────────────────────────────────
// 一次拉取、内存内复用：适合在多个筛选组件间共享的字典数据。写操作就地增删改，不重拉。
export type CachedCollectionOptions<T extends BaseData, VariantT extends T = T> = {
  newItem: () => T;
  fetchFn: () => Promise<VariantT[]>;
  /** 兜底过期时间(ms)：每个 use* 被调用前都会按此时长做一次 refreshIfStale。 */
  maxAge: number;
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
   * 不传 maxAge 时用 opts.maxAge 兜底。已在加载中则跳过（避免同一 tick 内重复触发）。
   * 走正常 reload 流程，status.loading 照常显示。
   */
  const refreshIfStale = (maxAge: number = opts.maxAge) => {
    if (status.loading) return;
    if (Date.now() - lastFetched.value > maxAge) void reload();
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

  const useAll = (): AsyncState<VariantT[]> => {
    refreshIfStale();
    return [sorted, status, reload];
  };

  const useItem = (id: Ref<BaseId | undefined>): AsyncState<VariantT | undefined> => {
    refreshIfStale();
    return [computed(() => (id.value ? items.value.find((i) => i.id === id.value) : undefined)), status, reload];
  };

  const useRemoval = (id: Ref<BaseId | undefined>): Removal<T> => {
    refreshIfStale();
    const itemAs = useItem(id);
    const fn = () => (id.value ? opts.removeFn(id.value) : Promise.reject(new Error("id is required")));
    const [, rmStatus, rmExecute] = useAsyncState<T | undefined>(fn, undefined, {
      onSuccess: (r) => r && _remove(r.id),
    });

    return [rmStatus, rmExecute, itemAs];
  };

  const useUpsert = (id: Ref<BaseId | undefined>): Upsert<T> => {
    refreshIfStale();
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

// ── offset 分页 ──────────────────────────────────────────────────────────────
// 驱动源是 page / limit；offset 由 fetchFn 自行从 page/limit 计算（offset = (page-1)*limit）。
// filter 全程是一个字符串：序列化/反序列化由使用者完成。
export type PaginatedQuery = { page: number; limit: number; filter: string };
export type PaginatedPage<T> = { items: T[]; total: number };

export type PaginatedCollectionOptions<T extends BaseData, VariantT extends T = T> = {
  newItem: () => T;
  fetchFn: (query: PaginatedQuery) => Promise<PaginatedPage<VariantT>>;
  removeFn: (id: BaseId) => Promise<T>;
  upsertFn: (item: VariantT) => Promise<T>;
  upsertSchema: StandardSchemaV1;
  /** 外部页码 ref（如 useRouteQuery 返回值）；不传则内部新建 ref(1)。 */
  page?: Ref<number>;
  /** 外部每页条数 ref；不传则内部新建 ref(20)。 */
  limit?: Ref<number>;
  /** 外部筛选字符串 ref；不传则内部新建 ref("")。 */
  filter?: Ref<string>;
  /** >0：filter 变化后防抖(ms)自动回到第一页重拉；0(默认)：仅手动触发。 */
  debounce?: number;
};

export const usePaginatedCollection = <T extends BaseData, VariantT extends T = T>(
  opts: PaginatedCollectionOptions<T, VariantT>,
) => {
  // 驱动状态：page / limit / filter / total。offset 不是状态，由 fetchFn 从 page/limit 算。
  // page / limit / filter 可由外部注入（路由同步等场景），否则内部自建。
  const pageNo = opts.page ?? ref(1);
  const limit = opts.limit ?? ref(20);
  const filter = opts.filter ?? ref("");
  const total = ref(0);

  const query = (): PaginatedQuery => ({ page: pageNo.value, limit: limit.value, filter: filter.value });

  // 防乱序：每次发起自增序列号，仅最新一次的响应允许落地 total（旧响应直接丢弃当前值）。
  let seq = 0;
  const [items, status, execute] = useAsyncState<VariantT[]>(
    async (): Promise<VariantT[]> => {
      const my = ++seq;
      const res = await opts.fetchFn(query());
      if (my !== seq) return items.value; // 已有更新的请求在飞，丢弃本次结果
      total.value = res.total;
      return res.items;
    },
    [],
    { immediate: false },
  );

  // page / limit 是驱动源：变化即重拉（含外部 ref 触发的变更）。
  watch([pageNo, limit], () => void execute(), { immediate: true });

  // UI 对接层：pages / hasPrev / hasNext 由驱动状态 compute。limit 为 0 时兜底为 1，避免除零得 Infinity/NaN。
  const pages = computed(() => Math.max(1, Math.ceil(total.value / (limit.value || 1))));
  const go = (p: number) => {
    const next = Math.min(Math.max(1, p), pages.value);
    if (next === pageNo.value) return;
    pageNo.value = next; // 触发上面的 watch 重拉
  };

  const page: Pagination = reactive({
    page: pageNo,
    limit,
    total,
    pages,
    hasPrev: computed(() => pageNo.value > 1),
    hasNext: computed(() => pageNo.value < pages.value),
    go,
  });

  // filter 变化：debounce>0 时自动回到第一页重拉；为 0 则需手动 reload。
  const resetAndReload = async () => {
    if (pageNo.value !== 1)
      pageNo.value = 1; // watch 会重拉
    else await execute(); // 已在第一页：watch 不触发，直接重拉
  };
  if (opts.debounce) {
    watchDebounced(filter, () => void resetAndReload(), { debounce: opts.debounce });
  }

  const reload = async () => {
    await execute();
  };

  // 详情页等场景拿到的条目可能不在当前分页内：seed 注入本地副本，供 useItem / useUpsert 初始化表单。
  // 只作为 items 的兜底，不写入当前页列表；列表中的同 id 条目始终优先。
  const seeded = ref<Record<BaseId, VariantT>>({});
  const seed = (item: VariantT) => {
    seeded.value = { ...seeded.value, [item.id]: item };
  };

  const useAll = (): AsyncPaginatedList<VariantT[]> => [items, status, reload, page];

  const useItem = (id: Ref<BaseId | undefined>): AsyncState<VariantT | undefined> => [
    computed(() => {
      if (!id.value) return undefined;
      return items.value.find((i) => i.id === id.value) ?? seeded.value[id.value];
    }),
    status,
    reload,
  ];

  const useRemoval = (id: Ref<BaseId | undefined>): Removal<T> => {
    const itemAs = useItem(id);
    const fn = () => (id.value ? opts.removeFn(id.value) : Promise.reject(new Error("id is required")));
    const [, rmStatus, rmExecute] = useAsyncState<T | undefined>(fn, undefined, {
      // 无缓存：写后重拉当前页；若当前页已超出新的总页数（删空了末页），回退到最后一页。
      onSuccess: async () => {
        await execute();
        if (pageNo.value > pages.value) go(pages.value);
      },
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
      { onSuccess: () => void execute() }, // 无缓存：写后重拉当前页
    );
    return [form, issues, upsertStatus, upsertExecute, itemAs];
  };

  return { useAll, useItem, useRemoval, useUpsert, reload, page, filter, seed };
};

// ── cursor 分页 ──────────────────────────────────────────────────────────────
export type CursorQuery = { cursor: BaseId | null; limit: number; filter: string };
export type CursorPage<T> = { items: T[]; nextCursor: BaseId | null };

export type CursorCollectionOptions<T extends BaseData, VariantT extends T = T> = {
  newItem: () => T;
  fetchFn: (query: CursorQuery) => Promise<CursorPage<VariantT>>;
  removeFn: (id: BaseId) => Promise<T>;
  upsertFn: (item: VariantT) => Promise<T>;
  upsertSchema: StandardSchemaV1;
  /** 外部游标 ref（null 表示从头）；不传则内部新建 ref(null)。 */
  cursor?: Ref<BaseId | null>;
  /** 外部每次拉取条数 ref；不传则内部新建 ref(20)。 */
  limit?: Ref<number>;
  /** 外部筛选字符串 ref；不传则内部新建 ref("")。 */
  filter?: Ref<string>;
  /** >0：filter 变化后防抖(ms)自动清空游标重拉；0(默认)：仅手动触发。 */
  debounce?: number;
};

export const useCursorCollection = <T extends BaseData, VariantT extends T = T>(
  opts: CursorCollectionOptions<T, VariantT>,
) => {
  // 核心状态：cursor / limit / filter / hasMore。cursor / limit / filter 可由外部注入。
  const limit = opts.limit ?? ref(20);
  const cursorKey = opts.cursor ?? ref<BaseId | null>(null); // 下一页游标；null 表示从头
  const filter = opts.filter ?? ref("");
  const hasMore = ref(true);

  // 累积式：next() 追加，refresh() 清空后重拉首屏。
  // 通过 loadMode 切换重置/追加，统一走 execute()，使 status.loading 在两种场景都生效。
  let loadMode: "reset" | "append" = "reset";
  const loadFn = async (): Promise<VariantT[]> => {
    const reset = loadMode === "reset";
    const res = await opts.fetchFn({
      cursor: reset ? null : cursorKey.value,
      limit: limit.value,
      filter: filter.value,
    });
    cursorKey.value = res.nextCursor;
    hasMore.value = res.nextCursor != null;
    return reset ? res.items : [...items.value, ...res.items];
  };

  // resetOnExecute 必须关闭：next() 依赖旧 items 做追加，不能由 useAsyncState 在请求前清空。
  // refresh() 通过 loadMode="reset" 让 loadFn 返回替换数组，语义仍是整体替换。
  const [items, status, execute] = useAsyncState<VariantT[]>(loadFn, [], { immediate: true, resetOnExecute: false });

  // 清空游标，从头重新拉取首屏（语义上的「刷新」）。
  const refresh = async () => {
    cursorKey.value = null;
    hasMore.value = true;
    loadMode = "reset";
    await execute();
  };

  const next = async () => {
    if (!hasMore.value || status.loading) return;
    loadMode = "append";
    await execute();
  };

  // UI 对接层：直接暴露核心状态 + next()。
  const cursor: Cursor = reactive({ cursor: cursorKey, limit, hasMore, next });

  // limit 变化：清空游标从头重拉（与 offset 变体 watch limit 行为一致）。
  watch(limit, () => void refresh());

  // filter 变化：debounce>0 时自动清空游标重拉；为 0 则需手动 refresh。
  if (opts.debounce) {
    watchDebounced(filter, () => void refresh(), { debounce: opts.debounce });
  }

  const useAll = (): AsyncCursorList<VariantT[]> => [items, status, refresh, cursor];

  const useItem = (id: Ref<BaseId | undefined>): AsyncState<VariantT | undefined> => [
    computed(() => (id.value ? items.value.find((i) => i.id === id.value) : undefined)),
    status,
    refresh,
  ];

  const useRemoval = (id: Ref<BaseId | undefined>): Removal<T> => {
    const itemAs = useItem(id);
    const fn = () => (id.value ? opts.removeFn(id.value) : Promise.reject(new Error("id is required")));
    const [, rmStatus, rmExecute] = useAsyncState<T | undefined>(fn, undefined, {
      onSuccess: () => void refresh(), // 无缓存：写后从头重拉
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
      { onSuccess: () => void refresh() },
    );
    return [form, issues, upsertStatus, upsertExecute, itemAs];
  };

  return { useAll, useItem, useRemoval, useUpsert, refresh, cursor, filter };
};
