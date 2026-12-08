<script setup lang="ts">
import { EmptyValue } from "@geektr.cloud/acrux-ui/base";

const props = defineProps<{ scenario: string }>();
</script>

<template>
  <div v-if="props.scenario === 'default'" class="flex items-center gap-2 text-xs">
    <span>未填写：</span>
    <EmptyValue title="没有可显示的值" />
  </div>
  <div v-else-if="props.scenario === 'slot'" class="flex flex-wrap items-center gap-5 text-xs">
    <span class="flex items-center gap-1">文本占位 <EmptyValue>未设置</EmptyValue></span>
    <span class="flex items-center gap-1">自定义样式 <EmptyValue class="italic">N/A</EmptyValue></span>
  </div>
  <dl v-else-if="props.scenario === 'context'" class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs">
    <dt>名称</dt>
    <dd>Acrux</dd>
    <dt>描述</dt>
    <dd><EmptyValue /></dd>
    <dt>所有者</dt>
    <dd><EmptyValue>未分配</EmptyValue></dd>
  </dl>
</template>
