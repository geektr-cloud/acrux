<script setup lang="ts">
import { defineComponent, h } from "vue";
import { defineAsyncView } from "@geektr.cloud/acrux-ui/display";

const props = defineProps<{ scenario: string }>();
const delay = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
const LoadedContent = defineComponent({
  name: "AsyncViewDemoContent",
  setup: () => () =>
    h("div", { class: "border-border grid gap-1 border p-3 text-xs" }, [
      h("strong", "动态视图已加载"),
      h("span", { class: "text-muted-foreground" }, "内容来自本地、可确定的 loader。"),
    ]),
});

const SuccessView = defineAsyncView(
  async () => {
    await delay(20);
    return { default: LoadedContent };
  },
  { loadingText: "成功视图加载中…" },
);
const ErrorView = defineAsyncView(
  async () => {
    await delay(20);
    throw new Error("固定的动态分块加载失败");
  },
  { loadingText: "失败视图加载中…", errorText: "动态视图加载失败", retryLabel: "重试失败视图" },
);
let retryAttempts = 0;
const RetryView = defineAsyncView(
  async () => {
    retryAttempts += 1;
    await delay(20);
    if (retryAttempts === 1) throw new Error("首次加载失败，第二次将成功");
    return { default: LoadedContent };
  },
  { loadingText: "重试视图加载中…", errorText: "首次加载失败", retryLabel: "重新执行 loader" },
);
const LoadingView = defineAsyncView(() => new Promise<{ default: typeof LoadedContent }>(() => {}), {
  loadingText: "动态视图持续加载中…",
});
</script>

<template>
  <SuccessView v-if="props.scenario === 'success'" />
  <ErrorView v-else-if="props.scenario === 'error'" />
  <RetryView v-else-if="props.scenario === 'retry'" />
  <LoadingView v-else-if="props.scenario === 'loading'" />
</template>
