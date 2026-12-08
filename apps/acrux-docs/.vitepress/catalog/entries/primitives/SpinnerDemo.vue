<script setup lang="ts">
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Spinner } from "@geektr.cloud/acrux-ui/ui/spinner";

const props = defineProps<{ scenario: string }>();
</script>

<template>
  <div v-if="props.scenario === 'inline'" class="flex items-center gap-2 text-xs">
    <Spinner />
    <span>正在加载固定示例</span>
  </div>
  <div v-else-if="props.scenario === 'sizes'" class="flex flex-wrap items-center gap-5">
    <span class="flex items-center gap-2 text-xs"><Spinner class="size-3" />小号加载中文本</span>
    <span class="flex items-center gap-2 text-xs"><Spinner class="size-6" />大号加载中文本</span>
    <Button type="button" disabled><Spinner />正在保存</Button>
  </div>
  <div v-else-if="props.scenario === 'reduced-motion'" class="flex items-center gap-2 text-xs">
    <Spinner class="motion-reduce:animate-none" />
    <span>减少动态效果偏好下静止显示</span>
  </div>
</template>
