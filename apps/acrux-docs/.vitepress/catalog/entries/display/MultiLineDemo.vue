<script setup lang="ts">
import { computed, ref } from "vue";
import { MultiLine } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const multiline = "第一行：保留换行\n  第二行：保留行首空格\n\n第四行：上一行为空行";
const longText =
  "长文本中的第一行，包含足够内容以验证 break-words 与 whitespace-pre-wrap 的组合效果。\n第二行继续保留显式换行，并在有限宽度内自动换行。";
const values = [multiline, longText, "", "   \n  ", null, undefined] as const;
const valueIndex = ref(0);
const value = computed<(typeof values)[number]>(() => values[valueIndex.value]);
const nextValue = () => {
  valueIndex.value = (valueIndex.value + 1) % values.length;
};
</script>

<template>
  <MultiLine
    v-if="props.scenario === 'lines'"
    :value="`${multiline}\n${longText}`"
    class="max-w-xl"
    aria-label="多行文本"
  />

  <div v-else-if="props.scenario === 'empty'" class="grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
    <div><span class="mb-1 block text-xs">undefined</span><MultiLine :value="undefined" /></div>
    <div><span class="mb-1 block text-xs">null</span><MultiLine :value="null" /></div>
    <div><span class="mb-1 block text-xs">空串</span><MultiLine value="" /></div>
    <div><span class="mb-1 block text-xs">纯空白</span><MultiLine value="   \n  " /></div>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="flex max-w-xl flex-col items-start gap-3">
    <MultiLine :value="value" class="w-full" data-playground="multi-line" />
    <span class="text-muted-foreground text-xs">固定样本 {{ valueIndex + 1 }} / {{ values.length }}</span>
    <Button type="button" variant="outline" size="sm" @click="nextValue">切换本地值</Button>
  </div>
</template>
