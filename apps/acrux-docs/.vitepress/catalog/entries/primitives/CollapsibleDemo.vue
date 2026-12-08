<script setup lang="ts">
import { ref } from "vue";
import { ChevronsUpDown } from "@lucide/vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@geektr.cloud/acrux-ui/ui/collapsible";

const props = defineProps<{ scenario: string }>();
const controlledOpen = ref(false);
const playgroundOpen = ref(false);
const modules = ["基础原语", "数据展示", "表单字段"];
</script>

<template>
  <Collapsible
    v-if="props.scenario === 'controlled'"
    v-model:open="controlledOpen"
    v-slot="{ open }"
    class="w-full max-w-md"
  >
    <div class="flex items-center justify-between gap-3">
      <span class="text-xs font-medium">模块列表（{{ open ? "已展开" : "已收起" }}）</span>
      <CollapsibleTrigger as-child>
        <Button type="button" variant="outline" size="sm">
          {{ open ? "收起" : "展开" }}<ChevronsUpDown aria-hidden="true" />
        </Button>
      </CollapsibleTrigger>
    </div>
    <CollapsibleContent class="mt-3 border p-3">
      <ul class="grid gap-2 text-xs">
        <li v-for="module in modules" :key="module">{{ module }}</li>
      </ul>
    </CollapsibleContent>
  </Collapsible>

  <Collapsible v-else-if="props.scenario === 'disabled'" :disabled="true" class="w-full max-w-md">
    <CollapsibleTrigger as-child disabled>
      <Button type="button" variant="outline" size="sm" disabled>禁用触发器</Button>
    </CollapsibleTrigger>
    <CollapsibleContent class="mt-3 border p-3 text-xs">禁用状态下不会显示此内容。</CollapsibleContent>
  </Collapsible>

  <div v-else-if="props.scenario === 'playground'" class="w-full max-w-md">
    <Collapsible v-model:open="playgroundOpen">
      <div class="flex items-center justify-between gap-3">
        <span class="text-xs font-medium">受控发布说明</span>
        <CollapsibleTrigger as-child>
          <Button type="button" variant="secondary" size="sm">
            {{ playgroundOpen ? "收起说明" : "展开说明" }}<ChevronsUpDown aria-hidden="true" />
          </Button>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent class="mt-3 grid gap-3 border p-3 text-xs">
        <p>内容区域使用默认插槽，可组合其他公共 primitive。</p>
        <Button type="button" variant="ghost" size="xs" class="w-fit" @click="playgroundOpen = false">关闭内容</Button>
      </CollapsibleContent>
    </Collapsible>
    <Button type="button" variant="outline" size="xs" class="mt-3" @click="playgroundOpen = false">重置为关闭</Button>
  </div>
</template>
