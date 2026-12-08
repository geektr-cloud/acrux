<script setup lang="ts">
import { computed, ref } from "vue";
import { DataItem } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const longLabel = ref(false);
const label = computed(() => (longLabel.value ? "带较长说明的本地标签" : "版本"));
const value = computed(() => (longLabel.value ? "固定值 v0.3.0；标签仍保持独立列，值区域可以收缩和换行。" : "v0.3.0"));
</script>

<template>
  <dl v-if="props.scenario === 'label'" class="divide-border divide-y text-xs">
    <DataItem label="运行环境">浏览器与 SSR</DataItem>
    <DataItem label="prop 标签不会显示">
      <template #label><span class="text-primary">插槽标签优先</span></template>
      自定义 dt 内容
    </DataItem>
    <DataItem>label 缺省时 dt 为空，值仍正常渲染。</DataItem>
  </dl>

  <dl v-else-if="props.scenario === 'content'" class="divide-border divide-y text-xs">
    <DataItem label="空内容" />
    <DataItem label="富文本"
      ><span>支持 <strong>任意默认插槽</strong> 内容</span></DataItem
    >
    <DataItem label="长文本" class="items-start" data-example="long-value">
      <span class="break-words">
        DataItem 的值区域带有 min-w-0 和 flex-1；这段长文本用于观察值在有限空间中的换行，而不会改变组件的公共接口。
      </span>
    </DataItem>
  </dl>

  <dl v-else-if="props.scenario === 'playground'" class="divide-border divide-y text-xs">
    <DataItem :label="label" class="max-w-xl" data-playground="data-item">
      <span class="break-words">{{ value }}</span>
    </DataItem>
    <DataItem label="操作">
      <Button type="button" variant="outline" size="sm" @click="longLabel = !longLabel">切换标签与值</Button>
    </DataItem>
  </dl>
</template>
