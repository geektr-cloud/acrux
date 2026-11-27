<script setup lang="ts">
import { useTypeStore } from "@/stores/types";
import TypeList from "./TypeList.vue";
import TypeEditor from "./TypeEditor.vue";
import { PageEntry } from "@/components/acrux-ui/page";
import { useFormModel } from "@/components/acrux-ui/actions";

const { useAll } = useTypeStore();
const { create } = useFormModel(TypeEditor);

const [items, status, refresh] = useAll();
</script>

<template>
  <PageEntry
    title="分类"
    description="给 memo 归类（memo 也可以不属于任何分类）"
    :loading="status.loading"
    :error="status.error"
    :items="items"
    :on-retry="() => refresh()"
    :on-create="create"
  >
    <TypeList />
  </PageEntry>
</template>
