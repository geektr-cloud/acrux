<script setup lang="ts">
import { computed, ref } from "vue";
import { CircleCheck, Info, TriangleAlert } from "@lucide/vue";
import { Icon } from "@geektr.cloud/acrux-ui/base";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const sizes = ["xs", "sm", "md", "lg"] as const;
const playgroundSize = ref<(typeof sizes)[number]>("sm");
const nextSize = () => {
  const index = sizes.indexOf(playgroundSize.value);
  playgroundSize.value = sizes[(index + 1) % sizes.length] ?? "sm";
};
const playgroundLabel = computed(() => `当前 ${playgroundSize.value}，点击切换尺寸`);
</script>

<template>
  <div v-if="props.scenario === 'sizes'" class="flex items-end gap-4" aria-label="图标尺寸">
    <Icon v-for="size in sizes" :key="size" :icon="Info" :size="size" :aria-label="size" />
  </div>
  <div v-else-if="props.scenario === 'semantics'" class="flex items-center gap-4">
    <span class="flex items-center gap-2"><Icon :icon="CircleCheck" />装饰图标</span>
    <span class="flex items-center gap-2"><Icon :icon="TriangleAlert" aria-label="警告" />带名称图标</span>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="flex items-center gap-3">
    <Icon :icon="Info" :size="playgroundSize" aria-label="示例信息" />
    <Button type="button" variant="outline" size="sm" @click="nextSize">{{ playgroundLabel }}</Button>
  </div>
</template>
