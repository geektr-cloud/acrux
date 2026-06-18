<script setup lang="ts">
import { useMemoStore } from "@/stores/memos";
import MemoList from "./MemoList.vue";
import MemoEditor from "./MemoEditor.vue";
import { PageEntry } from "@/components/acrux-ui/page";
import { useFormModel } from "@/components/acrux-ui/actions";

const { useAll, refreshIfStale } = useMemoStore();
const { create } = useFormModel(MemoEditor);

const [items, status, refresh] = useAll();

// 进入页面时，若列表数据已超过 30s 则重新拉取。
void refreshIfStale(30_000);
</script>

<template>
  <PageEntry
    title="Memos"
    description="随手记录灵感与想法"
    :loading="status.loading"
    :error="status.error"
    :items="items"
    @retry="void refresh()"
    @create="create()"
  >
    <MemoList />
  </PageEntry>
</template>
