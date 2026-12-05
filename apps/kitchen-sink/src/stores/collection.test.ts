import { describe, expect, it, vi } from "vitest";
import { nextTick, ref } from "vue";
import type { StandardSchemaV1 } from "@standard-schema/spec";
import { useCursorCollection, usePaginatedCollection } from "@geektr.cloud/acrux-core";

type Row = { id: string; title: string };

const schema: StandardSchemaV1 = {
  "~standard": {
    version: 1,
    vendor: "test",
    validate: (value) => ({ value }),
  },
};

const common = {
  newItem: (): Row => ({ id: "", title: "" }),
  removeFn: async (id: string): Promise<Row> => ({ id, title: "" }),
  upsertFn: async (item: Row): Promise<Row> => item,
  upsertSchema: schema,
};

const row = (id: string): Row => ({ id, title: `Row ${id}` });

describe("useCursorCollection", () => {
  it("next() appends while refresh() replaces, repeatably", async () => {
    const collection = useCursorCollection<Row>({
      ...common,
      fetchFn: async ({ cursor }) =>
        cursor === null ? { items: [row("a")], nextCursor: "a" } : { items: [row("b")], nextCursor: null },
    });
    const [items, , , cursor] = collection.useAll();

    await vi.waitFor(() => expect(items.value.map((item) => item.id)).toEqual(["a"]));

    await cursor.next();
    expect(items.value.map((item) => item.id)).toEqual(["a", "b"]);
    expect(cursor.hasMore).toBe(false);

    await collection.refresh();
    expect(items.value.map((item) => item.id)).toEqual(["a"]);
    expect(cursor.hasMore).toBe(true);

    // 第二轮验证 append 不依赖首轮残留状态。
    await cursor.next();
    expect(items.value.map((item) => item.id)).toEqual(["a", "b"]);
    expect(cursor.hasMore).toBe(false);
  });
});

describe("usePaginatedCollection", () => {
  it("seed() initializes useUpsert for an item outside the current page without polluting the page", async () => {
    const detail = { id: "detail", title: "Detail from API" };
    const collection = usePaginatedCollection<Row>({
      ...common,
      fetchFn: async () => ({ items: [row("page")], total: 1 }),
    });
    const [items] = collection.useAll();
    await vi.waitFor(() => expect(items.value.map((item) => item.id)).toEqual(["page"]));

    collection.seed(detail);
    const id = ref<string | undefined>("detail");
    const [form] = collection.useUpsert(id);
    await nextTick();

    expect(form.id).toBe("detail");
    expect(form.title).toBe("Detail from API");
    // seed 只供 useItem/useUpsert 兜底，不应混入当前分页列表。
    expect(items.value.map((item) => item.id)).toEqual(["page"]);
  });
});
