<script setup lang="ts">
import { computed, ref } from "vue";
import { Info, Pencil, Settings } from "@lucide/vue";
import { IconBtn } from "@geektr.cloud/acrux-ui/base";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const variants = ["default", "outline", "secondary", "ghost", "destructive", "link"] as const;
const sizes = ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"] as const;
const playgroundVariant = ref<(typeof variants)[number]>("ghost");
const playgroundSize = ref<(typeof sizes)[number]>("icon");
const clicks = ref(0);
const customClicks = ref(0);

const nextVariant = () => {
  const index = variants.indexOf(playgroundVariant.value);
  playgroundVariant.value = variants[(index + 1) % variants.length] ?? "ghost";
};
const nextSize = () => {
  const index = sizes.indexOf(playgroundSize.value);
  playgroundSize.value = sizes[(index + 1) % sizes.length] ?? "icon";
};
const playgroundLabel = computed(() => `${playgroundVariant.value} / ${playgroundSize.value}`);
</script>

<template>
  <div v-if="props.scenario === 'variants'" class="flex flex-wrap items-center gap-3">
    <span v-for="variant in variants" :key="variant" class="flex items-center gap-1 text-xs">
      <IconBtn :icon="Settings" :variant="variant" :aria-label="`${variant} 设置`" :title="variant" />
      {{ variant }}
    </span>
  </div>
  <div v-else-if="props.scenario === 'sizes'" class="flex flex-wrap items-end gap-3">
    <span v-for="size in sizes" :key="size" class="flex flex-col items-center gap-1 text-xs">
      <IconBtn :icon="Info" :size="size" variant="outline" :aria-label="`${size} 信息`" />
      {{ size }}
    </span>
  </div>
  <div v-else-if="props.scenario === 'states'" class="flex flex-wrap items-center gap-4">
    <IconBtn :icon="Settings" aria-label="可用设置" title="设置" />
    <IconBtn :icon="Settings" aria-label="禁用设置" disabled />
    <IconBtn variant="outline" size="sm" aria-label="自定义编辑内容" @click="customClicks += 1">
      <Pencil aria-hidden="true" />
      编辑
    </IconBtn>
    <IconBtn as-child variant="secondary" size="sm">
      <button type="button" @click="customClicks += 1"><Pencil aria-hidden="true" />asChild</button>
    </IconBtn>
    <span role="status" class="text-xs text-muted-foreground">自定义内容点击 {{ customClicks }} 次</span>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="flex flex-wrap items-center gap-3">
    <IconBtn
      :icon="Settings"
      :variant="playgroundVariant"
      :size="playgroundSize"
      :aria-label="`实验区设置：${playgroundLabel}`"
      @click="clicks += 1"
    />
    <Button type="button" variant="outline" size="sm" @click="nextVariant">切换 variant</Button>
    <Button type="button" variant="outline" size="sm" @click="nextSize">切换 size</Button>
    <span role="status" class="text-xs">{{ playgroundLabel }}；点击 {{ clicks }} 次</span>
  </div>
</template>
