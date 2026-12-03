import type { StandardSchemaV1 } from "@standard-schema/spec";
import { nextTick, ref } from "vue";
import { describe, expect, it, vi } from "vitest";
import { useCachedCollection } from "./collection";

type Item = { id: string; name: string };
type ResolvedItem = Item & { resolved: string };

const upsertSchema = {
  "~standard": {
    version: 1,
    vendor: "acrux-test",
    validate: (value) => ({ value }),
  },
} satisfies StandardSchemaV1;

const newItem = (): Item => ({ id: "", name: "" });

describe("useCachedCollection", () => {
  it("loads once, sorts items, and skips refreshes while loading", async () => {
    let resolveFetch!: (items: Item[]) => void;
    const pending = new Promise<Item[]>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchFn = vi.fn(() => pending);
    const collection = useCachedCollection({
      newItem,
      fetchFn,
      maxAge: Infinity,
      removeFn: vi.fn(),
      upsertFn: vi.fn(),
      upsertSchema,
    });

    const [items, status] = collection.useAll();
    collection.refreshIfStale(0);
    collection.useItem(ref("a"));

    expect(status.loading).toBe(true);
    expect(fetchFn).toHaveBeenCalledOnce();

    resolveFetch([
      { id: "b", name: "second" },
      { id: "a", name: "first" },
    ]);
    await vi.waitFor(() => expect(status.loading).toBe(false));
    await nextTick();

    expect(items.value.map((item) => item.id)).toEqual(["a", "b"]);
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it("does not automatically refetch when maxAge is Infinity", async () => {
    const fetchFn = vi.fn(async (): Promise<Item[]> => [{ id: "a", name: "first" }]);
    const collection = useCachedCollection({
      newItem,
      fetchFn,
      maxAge: Infinity,
      removeFn: vi.fn(),
      upsertFn: vi.fn(),
      upsertSchema,
    });
    const [, status] = collection.useAll();
    await vi.waitFor(() => expect(status.loading).toBe(false));

    collection.useAll();
    collection.useItem(ref("a"));
    collection.useUpsert(ref<string>());
    collection.useRemoval(ref("a"));
    collection.refreshIfStale();
    await nextTick();

    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it("upserts locally in sorted order and resolves returned items without refetching", async () => {
    const fetchFn = vi.fn(async (): Promise<ResolvedItem[]> => [{ id: "a", name: "old", resolved: "initial" }]);
    const upsertFn = vi.fn(async (item: ResolvedItem): Promise<Item> => ({ id: item.id, name: item.name }));
    const resolveFn = vi.fn(async (item: Item): Promise<ResolvedItem> => ({
      ...item,
      resolved: `resolved:${item.name}`,
    }));
    const collection = useCachedCollection<Item, ResolvedItem>({
      newItem,
      fetchFn,
      maxAge: Infinity,
      sortFn: (a, b) => a.name.localeCompare(b.name),
      resolveFn,
      removeFn: vi.fn(),
      upsertFn,
      upsertSchema,
    });
    const [items, status] = collection.useAll();
    await vi.waitFor(() => expect(status.loading).toBe(false));

    const [form, , , update] = collection.useUpsert(ref<string | undefined>("a"));
    await nextTick();
    form.name = "updated";
    await update();
    await vi.waitFor(() => expect(items.value[0]?.name).toBe("updated"));

    const [newForm, , , create] = collection.useUpsert(ref<string>());
    newForm.id = "b";
    newForm.name = "created";
    await create();
    await vi.waitFor(() => expect(items.value).toHaveLength(2));

    expect(items.value).toEqual([
      { id: "b", name: "created", resolved: "resolved:created" },
      { id: "a", name: "updated", resolved: "resolved:updated" },
    ]);
    expect(resolveFn).toHaveBeenCalledTimes(2);
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it("removes only the successfully deleted item", async () => {
    const fetchFn = vi.fn(async (): Promise<Item[]> => [
      { id: "a", name: "first" },
      { id: "b", name: "second" },
    ]);
    const removeFn = vi.fn(async (id: string): Promise<Item> => ({ id, name: "removed" }));
    const collection = useCachedCollection({
      newItem,
      fetchFn,
      maxAge: Infinity,
      removeFn,
      upsertFn: vi.fn(),
      upsertSchema,
    });
    const [items, status] = collection.useAll();
    await vi.waitFor(() => expect(status.loading).toBe(false));

    const [removalStatus, remove] = collection.useRemoval(ref("a"));
    await remove();

    expect(removalStatus.error).toBeUndefined();
    expect(items.value).toEqual([{ id: "b", name: "second" }]);
    expect(removeFn).toHaveBeenCalledWith("a");
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it("keeps the item and exposes the error when deletion fails", async () => {
    const failure = new Error("delete failed");
    const collection = useCachedCollection({
      newItem,
      fetchFn: async (): Promise<Item[]> => [{ id: "a", name: "first" }],
      maxAge: Infinity,
      removeFn: async () => {
        throw failure;
      },
      upsertFn: vi.fn(),
      upsertSchema,
    });
    const [items, status] = collection.useAll();
    await vi.waitFor(() => expect(status.loading).toBe(false));

    const [removalStatus, remove] = collection.useRemoval(ref("a"));
    await remove();

    expect(removalStatus.error).toBe(failure);
    expect(items.value).toEqual([{ id: "a", name: "first" }]);
  });
});
