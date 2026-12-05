<script setup lang="ts">
import { useAuthStore } from "@/stores/auth";
import { useTypeStore } from "@/stores/types";
import TypeList from "./TypeList.vue";
import { PageEntry } from "@geektr.cloud/acrux-ui/page";
import { useFormModel } from "@geektr.cloud/acrux-ui/actions";

const { useAll } = useTypeStore();
const auth = useAuthStore();
const { create } = useFormModel(() => import("./TypeEditor.vue"));

const [items, status, refresh] = useAll();
</script>

<template>
  <PageEntry
    title="分类"
    description="给 memo 归类（memo 也可以不属于任何分类）"
    :loading="status.loading"
    :error="status.error"
    :items="items"
    @retry="refresh"
    :on-create="auth.authenticated ? create : undefined"
  >
    <TypeList />
  </PageEntry>
</template>
