<script setup lang="ts">
import { Skeleton } from "@geektr.cloud/acrux-ui/ui/skeleton";

const props = defineProps<{ scenario: string }>();
</script>

<template>
  <div v-if="props.scenario === 'shapes'" class="grid gap-4">
    <div class="flex items-center gap-3" aria-hidden="true">
      <Skeleton class="size-10 rounded-full" />
      <div class="grid gap-2">
        <Skeleton class="h-3 w-32 max-w-full" />
        <Skeleton class="h-3 w-20 max-w-full" />
      </div>
    </div>
    <div class="grid gap-2" aria-hidden="true">
      <Skeleton class="h-3 w-64 max-w-full" />
      <Skeleton class="h-3 w-56 max-w-full" />
      <Skeleton class="h-3 w-24 max-w-full" />
    </div>
    <span class="text-muted-foreground text-xs">头像、标题与三行正文占位</span>
  </div>
  <div v-else-if="props.scenario === 'composition'" class="grid max-w-sm gap-3">
    <div class="border-border grid gap-3 border p-4" aria-hidden="true">
      <Skeleton class="h-32 w-full" />
      <Skeleton class="h-4 w-2/3" />
      <div class="grid gap-2">
        <Skeleton class="h-3 w-full" />
        <Skeleton class="h-3 w-5/6" />
      </div>
      <div class="flex items-center gap-2">
        <Skeleton class="size-6 rounded-full" />
        <Skeleton class="h-3 w-24" />
      </div>
    </div>
    <span class="text-muted-foreground text-xs">文章卡片加载布局</span>
  </div>
  <div v-else-if="props.scenario === 'reduced-motion'" class="grid max-w-sm gap-3">
    <div class="grid gap-2" aria-hidden="true">
      <Skeleton class="h-4 w-40 max-w-full motion-reduce:animate-none" />
      <Skeleton class="h-3 w-64 max-w-full motion-reduce:animate-none" />
      <Skeleton class="h-3 w-52 max-w-full motion-reduce:animate-none" />
    </div>
    <span class="text-muted-foreground text-xs">系统偏好减少动态效果时，占位块保持静止。</span>
  </div>
</template>
