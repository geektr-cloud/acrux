<script setup lang="ts">
import { ref } from "vue";
import { Disclosure, Notice } from "@geektr.cloud/acrux-ui/display";

const props = defineProps<{ scenario: string }>();
const open = ref(true);
</script>

<template>
  <Disclosure v-if="props.scenario === 'closed'" summary="查看实现说明">
    默认插槽中的补充内容在展开后可见。
  </Disclosure>
  <div v-else-if="props.scenario === 'open'" class="grid gap-2">
    <Disclosure v-model:open="open" summary="受控折叠区域" aria-label="受控折叠示例">
      当前为{{ open ? "展开" : "折叠" }}状态，点击标题可切换。
    </Disclosure>
    <span class="text-muted-foreground text-xs" role="status">open = {{ open }}</span>
  </div>
  <Disclosure v-else-if="props.scenario === 'slots'" summary="包含结构化内容" :open="true">
    <div class="grid gap-2">
      <p>默认插槽支持段落、列表与其他公共组件。</p>
      <ul class="list-disc pl-4">
        <li>保留语义 HTML</li>
        <li>内容随区域一起展开或收起</li>
      </ul>
      <Notice tone="info" title="插槽提示">这里嵌套一个公共 Notice。</Notice>
    </div>
  </Disclosure>
</template>
