<script setup lang="ts">
import { computed, ref } from "vue";
import { Card } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const showHeader = ref(true);
const wide = ref(false);
const title = computed(() => (showHeader.value ? "本地设置" : undefined));
const description = computed(() => (showHeader.value ? "仅修改此 playground 的本地状态" : undefined));
</script>

<template>
  <Card
    v-if="props.scenario === 'props'"
    title="实例摘要"
    description="由 title 与 description props 渲染"
    class="max-w-xl"
    data-example="props"
  >
    <p class="text-xs">默认插槽中的正文不依赖头部是否存在。</p>
  </Card>

  <Card v-else-if="props.scenario === 'slots'" class="max-w-xl" title="被覆盖的 prop 标题">
    <template #title><span class="text-primary">自定义标题插槽</span></template>
    <template #description>描述插槽覆盖同名的 description prop 位置。</template>
    <template #actions>
      <Button type="button" variant="outline" size="sm">本地操作</Button>
    </template>
    <div class="flex flex-col gap-2 text-xs">
      <span>default 插槽正文</span>
      <span class="text-muted-foreground">actions 插槽位于头部右侧并跨两行对齐。</span>
    </div>
  </Card>

  <div v-else-if="props.scenario === 'content'" class="flex max-w-xl flex-col gap-4">
    <Card data-example="without-header">
      <p class="text-xs">没有标题、描述和操作时不渲染头部，只保留正文。</p>
    </Card>
    <Card
      title="带长标题的卡片：用于验证紧凑布局中的文本换行"
      description="这是一段较长的描述，用于确认标题、描述和正文可以同时存在且保持清晰的内容层级。"
    >
      <p class="break-words text-xs">
        长正文同样保留在 CardContent 内。卡片负责结构和语义，不限制调用方放入文本、列表或其他本地内容。
      </p>
    </Card>
  </div>

  <Card
    v-else-if="props.scenario === 'playground'"
    :title="title"
    :description="description"
    :class="wide ? 'max-w-xl' : 'max-w-sm'"
    data-playground="card"
  >
    <div class="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" @click="showHeader = !showHeader">
        {{ showHeader ? "移除头部" : "恢复头部" }}
      </Button>
      <Button type="button" variant="outline" size="sm" @click="wide = !wide">切换 class 宽度</Button>
    </div>
    <p class="text-xs">当前状态只保存在此组件实例中。</p>
  </Card>
</template>
