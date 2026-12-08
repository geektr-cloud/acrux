<script setup lang="ts">
import { VSeparator } from "@geektr.cloud/acrux-ui/base";

const props = defineProps<{ scenario: string }>();
const heights = ["h-3", "h-5", "h-8"] as const;
</script>

<template>
  <div v-if="props.scenario === 'inline'" class="flex h-6 items-center text-xs">
    <span>列表</span>
    <VSeparator />
    <span>12 项</span>
    <VSeparator />
    <span>已同步</span>
  </div>
  <div v-else-if="props.scenario === 'sizing'" class="flex items-end gap-6">
    <span v-for="height in heights" :key="height" class="flex items-center gap-1 text-xs">
      内容
      <VSeparator :class="`mx-2 ${height}`" />
      {{ height }}
    </span>
  </div>
  <div v-else-if="props.scenario === 'semantics'" class="flex flex-wrap items-center gap-6">
    <span class="flex h-5 items-center text-xs">装饰分隔<VSeparator /><span>辅助技术忽略</span></span>
    <span class="flex h-5 items-center text-xs">
      语义分隔
      <VSeparator :decorative="false" aria-label="状态分组分隔" />
      <span>separator role</span>
    </span>
  </div>
</template>
