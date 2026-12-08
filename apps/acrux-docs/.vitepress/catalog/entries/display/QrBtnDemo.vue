<script setup lang="ts">
import { ref } from "vue";
import { AsyncError, QrBtn } from "@geektr.cloud/acrux-ui/display";

const props = defineProps<{ scenario: string }>();
const qrValue = "https://example.com/acrux-ui?catalog=qr";
const triggerBoundary = ref<HTMLElement | null>(null);
const failNextOpen = ref(true);
const openError = ref<unknown>(null);

// 在触发器边界注入一次确定的 open 失败；重试后进入真实 QrBtn 流程。
const injectOpenFailure = (event: Event) => {
  if (!failNextOpen.value) return;
  event.preventDefault();
  event.stopPropagation();
  failNextOpen.value = false;
  openError.value = new Error("模拟模态服务不可用");
};

const retryOpen = () => {
  openError.value = null;
  triggerBoundary.value?.querySelector("button")?.click();
};
</script>

<template>
  <div v-if="props.scenario === 'empty'" class="flex items-center gap-3">
    <QrBtn value="" label="二维码不可用" />
    <span class="text-muted-foreground text-xs">空值使按钮保持禁用</span>
  </div>
  <div v-else-if="props.scenario === 'modal'" class="flex flex-wrap items-center gap-4">
    <span class="flex items-center gap-2 text-xs">
      <QrBtn :value="qrValue" label="查看示例二维码" modal-title="示例链接" />
      默认尺寸
    </span>
    <span class="flex items-center gap-2 text-xs">
      <QrBtn :value="qrValue" small label="查看小型示例二维码" modal-title="小型触发器" />
      small
    </span>
  </div>
  <div v-else-if="props.scenario === 'open-error'" class="grid justify-items-start gap-2">
    <div ref="triggerBoundary" @click.capture="injectOpenFailure">
      <QrBtn :value="qrValue" label="打开可能失败的二维码" error-text="二维码打开失败" retry-label="重试打开" />
    </div>
    <AsyncError
      v-if="openError !== null"
      :error="openError"
      title="二维码打开失败"
      retry-label="重试打开"
      @retry="retryOpen"
    />
    <span v-else class="text-muted-foreground text-xs">首次点击注入失败；重试会打开真实模态。</span>
  </div>
</template>
