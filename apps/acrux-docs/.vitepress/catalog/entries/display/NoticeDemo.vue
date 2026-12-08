<script setup lang="ts">
import { ref } from "vue";
import { Notice } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const tones = [
  { value: "info", label: "信息", body: "用于补充上下文。" },
  { value: "success", label: "成功", body: "操作已按预期完成。" },
  { value: "warning", label: "警告", body: "继续操作前需要确认。" },
  { value: "error", label: "错误", body: "操作失败，可采取恢复动作。" },
] as const;
const actionDone = ref(false);
</script>

<template>
  <div v-if="props.scenario === 'tones'" class="grid gap-3">
    <Notice v-for="tone in tones" :key="tone.value" :tone="tone.value" :title="`${tone.label} · 描边`" :filled="false">
      {{ tone.body }}
    </Notice>
    <Notice
      v-for="tone in tones"
      :key="`${tone.value}-filled`"
      :tone="tone.value"
      :title="`${tone.label} · 填充`"
      filled
    >
      {{ tone.body }}
    </Notice>
  </div>
  <div v-else-if="props.scenario === 'title-actions'" class="grid gap-3">
    <Notice tone="error" title="同步失败">
      本地示例尚未完成同步。
      <template #actions>
        <Button type="button" variant="secondary" size="sm" @click="actionDone = true">重试</Button>
        <Button type="button" variant="ghost" size="sm" @click="actionDone = false">重置</Button>
      </template>
    </Notice>
    <Notice tone="info">这个 Notice 没有 title，只保留正文。</Notice>
    <span v-if="actionDone" class="text-muted-foreground text-xs" role="status">已触发重试动作。</span>
  </div>
  <div v-else-if="props.scenario === 'roles'" class="grid gap-3">
    <Notice tone="info" title="默认 status">非错误 tone 默认使用 status。</Notice>
    <Notice tone="error" title="默认 alert">error 默认使用 alert。</Notice>
    <Notice tone="error" role="status" title="显式 status">错误样式也可以使用显式 status。</Notice>
    <Notice tone="warning" role="alert" title="显式 alert">警告样式可以提升为 alert。</Notice>
  </div>
</template>
