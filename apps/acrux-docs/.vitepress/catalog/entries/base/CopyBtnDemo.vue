<script setup lang="ts">
import { onBeforeUnmount, ref, useId } from "vue";
import { CopyBtn } from "@geektr.cloud/acrux-ui/base";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Input } from "@geektr.cloud/acrux-ui/ui/input";
import { Label } from "@geektr.cloud/acrux-ui/ui/label";

const props = defineProps<{ scenario: string }>();
const valueId = useId();
const draft = ref("Acrux 本地复制文本");
const failMode = ref(false);
let originalClipboard: PropertyDescriptor | undefined;
let clipboardCaptured = false;
let restoreTimer: ReturnType<typeof setTimeout> | undefined;

const restoreClipboard = () => {
  if (restoreTimer !== undefined) {
    clearTimeout(restoreTimer);
    restoreTimer = undefined;
  }
  if (!clipboardCaptured) return;
  if (originalClipboard) Object.defineProperty(navigator, "clipboard", originalClipboard);
  else Reflect.deleteProperty(navigator, "clipboard");
  clipboardCaptured = false;
  originalClipboard = undefined;
};

const failCopy = () => {
  restoreClipboard();
  originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  clipboardCaptured = true;
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: () => Promise.reject(new Error("本地模拟剪贴板拒绝")) },
  });
  restoreTimer = setTimeout(restoreClipboard, 0);
};

const failCopyInPlayground = () => {
  if (failMode.value) failCopy();
};

onBeforeUnmount(restoreClipboard);
</script>

<template>
  <div v-if="props.scenario === 'states'" class="flex flex-wrap items-center gap-5 text-xs">
    <span class="flex items-center gap-1">可复制 <CopyBtn value="可复制内容" label="复制可复制内容" /></span>
    <span class="flex items-center gap-1">禁用 <CopyBtn value="不可复制内容" label="禁用复制" disabled /></span>
    <span class="flex items-center gap-1">空值 <CopyBtn value="" label="复制空值" /></span>
  </div>
  <div v-else-if="props.scenario === 'feedback'" class="flex flex-wrap items-center gap-6 text-xs">
    <span class="flex items-center gap-1">
      真实复制
      <CopyBtn value="Acrux 真实复制" label="复制真实文本" copied-text="真实文本已复制" />
    </span>
    <span class="flex items-center gap-1" @click.capture="failCopy">
      模拟拒绝
      <CopyBtn value="不会写入的文本" label="模拟复制失败" failed-text="本地模拟：剪贴板被拒绝" />
    </span>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="flex max-w-xl flex-col gap-3">
    <div class="flex flex-col gap-1">
      <Label :for="valueId">复制内容</Label>
      <Input :id="valueId" v-model="draft" />
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        size="sm"
        :variant="failMode ? 'outline' : 'default'"
        :aria-pressed="!failMode"
        @click="failMode = false"
      >
        真实复制
      </Button>
      <Button
        type="button"
        size="sm"
        :variant="failMode ? 'default' : 'outline'"
        :aria-pressed="failMode"
        @click="failMode = true"
      >
        模拟失败
      </Button>
      <span @click.capture="failCopyInPlayground">
        <CopyBtn
          :value="draft"
          label="复制实验区文本"
          copied-text="实验区文本已复制"
          failed-text="实验区模拟复制失败"
        />
      </span>
    </div>
  </div>
</template>
