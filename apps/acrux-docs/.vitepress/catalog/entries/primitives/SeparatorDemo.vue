<script setup lang="ts">
import { computed, ref } from "vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Separator } from "@geektr.cloud/acrux-ui/ui/separator";

const props = defineProps<{ scenario: string }>();
const orientation = ref<"horizontal" | "vertical">("horizontal");
const vertical = computed(() => orientation.value === "vertical");
</script>

<template>
  <div v-if="props.scenario === 'orientations'" class="grid max-w-md gap-6">
    <div class="grid gap-3 text-xs">
      <span>上方内容</span>
      <Separator orientation="horizontal" />
      <span>下方内容</span>
    </div>
    <div class="flex h-8 items-center gap-3 text-xs">
      <span>文档</span>
      <Separator orientation="vertical" />
      <span>设置</span>
      <Separator orientation="vertical" />
      <span>历史</span>
    </div>
  </div>
  <div v-else-if="props.scenario === 'semantics'" class="grid max-w-md gap-3 text-xs">
    <p>装饰分隔只提供视觉区隔。</p>
    <Separator :decorative="true" />
    <p>语义分隔向辅助技术暴露 separator 角色。</p>
    <Separator :decorative="false" aria-label="内容主题分隔" />
    <p>后续内容</p>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="grid max-w-md gap-4">
    <div :class="vertical ? 'flex h-10 items-center gap-3 text-xs' : 'grid gap-3 text-xs'">
      <span>第一项</span>
      <Separator :orientation="orientation" />
      <span>第二项</span>
    </div>
    <Button
      type="button"
      variant="outline"
      size="sm"
      class="w-fit"
      @click="orientation = vertical ? 'horizontal' : 'vertical'"
    >
      切换为{{ vertical ? "水平" : "垂直" }}方向
    </Button>
  </div>
</template>
