<script setup lang="ts">
import { computed, ref } from "vue";
import { CopyTag } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const variants = ["raw", "default", "secondary", "destructive", "outline", "ghost", "link"] as const;
const variantIndex = ref(0);
const hasValue = ref(true);
const variant = computed(() => variants[variantIndex.value]);
const nextVariant = () => {
  variantIndex.value = (variantIndex.value + 1) % variants.length;
};
</script>

<template>
  <div v-if="props.scenario === 'variants'" class="flex max-w-2xl flex-col items-start gap-3">
    <div v-for="item in variants" :key="item" class="flex items-center gap-3">
      <span class="w-20 text-xs">{{ item }}</span>
      <CopyTag :variant="item" :label="`标签 ${item}`" :value="`copy-${item}`" />
    </div>
  </div>

  <div v-else-if="props.scenario === 'values'" class="flex max-w-xl flex-col items-start gap-3">
    <span class="text-xs">无 props：<CopyTag /></span>
    <span class="text-xs">空串：<CopyTag label="" value="" /></span>
    <span class="text-xs">仅 value：<CopyTag value="value-as-label" variant="secondary" /></span>
    <span class="text-xs">label 优先：<CopyTag label="显示 label" value="复制 value" variant="outline" /></span>
    <div class="w-64">
      <CopyTag
        class="w-full"
        variant="secondary"
        label="很长的标签文本会在受限容器中截断，避免标签撑破布局；复制值仍保持完整"
        value="完整的复制值不会被显示截断影响-tag-abcdefghijklmnopqrstuvwxyz-0123456789"
      />
    </div>
  </div>

  <div v-else-if="props.scenario === 'copy'" class="flex max-w-xl flex-col items-start gap-3">
    <CopyTag
      label="本地发布令牌"
      value="acrux-local-copy-fixture"
      variant="outline"
      copy-label="复制本地令牌"
      copied-text="令牌复制成功"
      copy-failed-text="令牌复制失败，请检查剪贴板权限"
    />
    <p class="text-muted-foreground text-xs">
      点击图标使用浏览器剪贴板；成功时播报“令牌复制成功”，失败时显示自定义错误，约两秒后回到初始状态。
    </p>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="flex flex-col items-start gap-3">
    <CopyTag
      :variant="variant"
      label="本地标签"
      :value="hasValue ? 'playground-copy-value' : undefined"
      data-playground="copy-tag"
    />
    <span class="text-muted-foreground text-xs">variant：{{ variant }}；value：{{ hasValue ? "存在" : "空" }}</span>
    <div class="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" @click="nextVariant">切换 variant</Button>
      <Button type="button" variant="outline" size="sm" @click="hasValue = !hasValue">切换 value</Button>
    </div>
  </div>
</template>
