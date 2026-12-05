<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useMemoStore } from "@/stores/memos";
import { useTypeStore } from "@/stores/types";
import MemoList from "./MemoList.vue";
import { PageEntry } from "@geektr.cloud/acrux-ui/page";
import { IconBtn } from "@geektr.cloud/acrux-ui/base";
import { useFormModel } from "@geektr.cloud/acrux-ui/actions";
import { Select } from "@geektr.cloud/acrux-ui/fields";
import { Input } from "@geektr.cloud/acrux-ui/ui/input";
import { ChevronLeft, ChevronRight } from "@lucide/vue";

const store = useMemoStore();
const auth = useAuthStore();
const { useAll } = store;
const { create } = useFormModel(() => import("./MemoEditor.vue"));

const [items, status, refresh, page] = useAll();

// 分类下拉数据。
const { useAll: useAllTypes } = useTypeStore();
const [types] = useAllTypes();
const typeOptions = computed(() =>
  types.value.map((type) => ({ value: type.id, label: type.name || type.id.slice(0, 8) })),
);

// 本地 search / typeId → 序列化进 store.filter（JSON）。store debounce 后自动回到第 1 页重拉。
const search = ref("");
const typeId = ref<string | null>(null);
watch([search, typeId], ([s, t]) => {
  const f: { search?: string; typeId?: string } = {};
  if (s) f.search = s;
  if (t) f.typeId = t;
  const json = JSON.stringify(f);
  store.filter = json === "{}" ? "" : json;
});

const rangeLabel = computed(() => `第 ${page.page} / ${page.pages} 页 · 共 ${page.total} 条`);
</script>

<template>
  <PageEntry
    title="Memos"
    description="随手记录灵感与想法（offset 分页）"
    :loading="status.loading"
    :error="status.error"
    :items="items"
    @retry="refresh"
    :on-create="auth.authenticated ? create : undefined"
  >
    <template #actions>
      <Input
        v-model="search"
        class="w-full min-w-0 sm:w-48"
        placeholder="搜索标题/内容..."
        aria-label="搜索 memo 标题或内容"
      />
      <Select
        v-model="typeId"
        :items="typeOptions"
        placeholder="全部分类"
        clearable
        aria-label="按分类筛选"
        class="w-full min-w-0 sm:w-auto"
      />
    </template>

    <MemoList />

    <div v-if="items.length > 0" class="flex items-center justify-between pt-2 text-xs text-muted-foreground">
      <span>{{ rangeLabel }}</span>
      <div class="flex items-center gap-2">
        <IconBtn
          :icon="ChevronLeft"
          variant="secondary"
          aria-label="上一页"
          title="上一页"
          :disabled="!page.hasPrev"
          @click="page.go(page.page - 1)"
        />
        <IconBtn
          :icon="ChevronRight"
          variant="secondary"
          aria-label="下一页"
          title="下一页"
          :disabled="!page.hasNext"
          @click="page.go(page.page + 1)"
        />
      </div>
    </div>
  </PageEntry>
</template>
