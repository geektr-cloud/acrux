<script setup lang="ts">
import { ref } from "vue";
import { FileSearch, Inbox, Plus } from "@lucide/vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@geektr.cloud/acrux-ui/ui/empty";

const props = defineProps<{ scenario: string }>();
const restored = ref(false);
</script>

<template>
  <Empty v-if="props.scenario === 'composition'" class="w-full max-w-md border">
    <EmptyHeader>
      <EmptyMedia variant="icon"><FileSearch aria-hidden="true" /></EmptyMedia>
      <EmptyTitle>没有匹配的文档</EmptyTitle>
      <EmptyDescription>当前固定筛选条件没有结果，可清除筛选或创建文档。</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <div class="flex flex-wrap justify-center gap-2">
        <Button type="button" size="sm"><Plus aria-hidden="true" />创建文档</Button>
        <Button type="button" variant="outline" size="sm">清除筛选</Button>
      </div>
    </EmptyContent>
  </Empty>

  <div v-else-if="props.scenario === 'media'" class="grid w-full max-w-2xl gap-4 md:grid-cols-2">
    <Empty class="border p-4">
      <EmptyHeader>
        <EmptyMedia><Inbox class="size-8" aria-hidden="true" /></EmptyMedia>
        <EmptyTitle>default</EmptyTitle>
        <EmptyDescription>透明背景，由插槽决定媒体尺寸。</EmptyDescription>
      </EmptyHeader>
    </Empty>
    <Empty class="border p-4">
      <EmptyHeader>
        <EmptyMedia variant="icon"><Inbox aria-hidden="true" /></EmptyMedia>
        <EmptyTitle>icon</EmptyTitle>
        <EmptyDescription>方形背景和统一图标尺寸。</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="w-full max-w-md">
    <Empty v-if="!restored" class="border">
      <EmptyHeader>
        <EmptyMedia variant="icon"><Inbox aria-hidden="true" /></EmptyMedia>
        <EmptyTitle>列表为空</EmptyTitle>
        <EmptyDescription>点击恢复固定结果，状态只保留在本地。</EmptyDescription>
      </EmptyHeader>
      <EmptyContent><Button type="button" size="sm" @click="restored = true">恢复结果</Button></EmptyContent>
    </Empty>
    <div v-else class="grid gap-3 border p-4 text-xs">
      <ul class="grid gap-2">
        <li>架构决策</li>
        <li>组件规范</li>
        <li>发布记录</li>
      </ul>
      <Button type="button" variant="outline" size="sm" class="w-fit" @click="restored = false">恢复空态</Button>
    </div>
  </div>
</template>
