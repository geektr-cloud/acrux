<script setup lang="ts">
import { computed, ref } from "vue";
import { DataItem, DataView } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const widths = ["max-w-sm", "max-w-xl"] as const;
const widthIndex = ref(0);
const width = computed(() => widths[widthIndex.value]);
const nextWidth = () => {
  widthIndex.value = (widthIndex.value + 1) % widths.length;
};
</script>

<template>
  <DataView v-if="props.scenario === 'items'" aria-label="实例信息">
    <DataItem label="名称">本地实例</DataItem>
    <DataItem label="状态"><span class="text-primary">运行中</span></DataItem>
    <DataItem label="区域">本地开发</DataItem>
  </DataView>

  <DataView v-else-if="props.scenario === 'slots'" class="max-w-xl" aria-label="自定义定义列表">
    <DataItem label="此 prop 被插槽覆盖">
      <template #label><span class="text-primary">自定义标签</span></template>
      <span>值插槽可以包含 <strong>富文本</strong> 与任意组件。</span>
    </DataItem>
    <DataItem>
      <template #label>插槽标签</template>
      不设置 label prop 的条目
    </DataItem>
  </DataView>

  <DataView v-else-if="props.scenario === 'content'" aria-label="边界内容">
    <DataItem label="空值" />
    <DataItem label="空标签">值仍然存在</DataItem>
    <DataItem label="长文本">
      <span class="break-words">
        定义列表本身不截断值；这是一段用于验证窄容器内换行的长文本，调用方可以按内容需要添加 break-words 或其他排版类。
      </span>
    </DataItem>
  </DataView>

  <DataView
    v-else-if="props.scenario === 'playground'"
    :class="width"
    data-playground="data-view"
    aria-label="可调宽度列表"
  >
    <DataItem label="当前 class">{{ width }}</DataItem>
    <DataItem label="说明">只改变本地 class，不请求数据。</DataItem>
    <DataItem label="操作">
      <Button type="button" variant="outline" size="sm" @click="nextWidth">切换列表宽度</Button>
    </DataItem>
  </DataView>
</template>
