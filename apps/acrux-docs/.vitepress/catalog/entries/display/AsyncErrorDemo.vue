<script setup lang="ts">
import { ref } from "vue";
import { AsyncError, Notice } from "@geektr.cloud/acrux-ui/display";

const props = defineProps<{ scenario: string }>();
const error = new Error("固定的异步分块加载错误");
const recovered = ref(false);
</script>

<template>
  <div v-if="props.scenario === 'error'" class="grid gap-3">
    <AsyncError :error="error" title="编辑器加载失败" retry-label="重新加载编辑器" />
    <AsyncError error="固定字符串 rejection" title="字符串错误" />
  </div>
  <AsyncError v-else-if="props.scenario === 'without-error'" title="没有详情的加载错误" />
  <div v-else-if="props.scenario === 'retry'">
    <AsyncError
      v-if="!recovered"
      :error="error"
      title="可恢复的异步错误"
      retry-label="执行重试"
      @retry="recovered = true"
    />
    <Notice v-else tone="success" title="重试完成">retry 事件已触发，内容恢复成功。</Notice>
  </div>
</template>
