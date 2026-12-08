<script setup lang="ts">
import { reactive, ref, useId } from "vue";
import type { AsyncStatus } from "@geektr.cloud/acrux-core";
import { Select } from "@geektr.cloud/acrux-ui/fields";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

type Option = { value: string; label: string };

const props = defineProps<{ scenario: string }>();
const idPrefix = useId();
const fieldId = (name: string) => `${idPrefix}-${name}`;
const options: Option[] = [
  { value: "vue", label: "Vue" },
  { value: "vite", label: "Vite" },
  { value: "workers", label: "Cloudflare Workers" },
];
const longOptions: Option[] = [
  {
    value: "long-a",
    label: "具有很长名称且需要在小尺寸容器中检查截断行为的第一个本地选项",
  },
  {
    value: "long-b",
    label: "Second deterministic local option with an intentionally verbose English label for overflow verification",
  },
];

const readyStatus: AsyncStatus = reactive({ loading: false, error: null });
const loadingStatus: AsyncStatus = reactive({ loading: true, error: null });
const errorStatus: AsyncStatus = reactive({ loading: false, error: new Error("确定的本地 fixture 错误") });
const playgroundStatus: AsyncStatus = reactive({ loading: false, error: null });

const emptyValue = ref<string | null>(null);
const selectedValue = ref<string | null>("vite");
const clearableValue = ref<string | null>("vue");
const loadingValue = ref<string | null>(null);
const errorValue = ref<string | null>("vue");
const disabledValue = ref<string | null>("workers");
const noOptionsValue = ref<string | null>(null);
const longValue = ref<string | null>(null);
const playgroundValue = ref<string | null>("vue");
const playgroundClearable = ref(true);
const playgroundDisabled = ref(false);

const setPlaygroundState = (state: "ready" | "loading" | "error") => {
  playgroundStatus.loading = state === "loading";
  playgroundStatus.error = state === "error" ? new Error("本地命令模拟错误") : null;
};
const togglePlaygroundValue = () => {
  playgroundValue.value = playgroundValue.value === null ? "vue" : null;
};
</script>

<template>
  <div v-if="props.scenario === 'empty'" class="flex max-w-sm flex-col gap-2">
    <label :for="fieldId('empty')" class="text-xs font-medium">运行时</label>
    <Select
      :id="fieldId('empty')"
      v-model="emptyValue"
      :items="options"
      :status="readyStatus"
      placeholder="选择本地运行时"
    />
    <output aria-live="polite" class="text-xs text-muted-foreground">model={{ emptyValue ?? "null" }}</output>
  </div>

  <div v-else-if="props.scenario === 'selected'" class="flex max-w-sm flex-col gap-2">
    <label :for="fieldId('selected')" class="text-xs font-medium">构建工具</label>
    <Select :id="fieldId('selected')" v-model="selectedValue" :items="options" :status="readyStatus" />
    <output aria-live="polite" class="text-xs text-muted-foreground">model={{ selectedValue }}</output>
  </div>

  <div v-else-if="props.scenario === 'clearable'" class="flex max-w-sm flex-col gap-2">
    <label :for="fieldId('clearable')" class="text-xs font-medium">可清除框架</label>
    <Select
      :id="fieldId('clearable')"
      v-model="clearableValue"
      :items="options"
      :status="readyStatus"
      clearable
      clear-text="清除框架选择"
    />
    <output aria-live="polite" class="text-xs text-muted-foreground">model={{ clearableValue ?? "null" }}</output>
  </div>

  <div v-else-if="props.scenario === 'loading'" class="flex max-w-sm flex-col gap-2">
    <label :for="fieldId('loading')" class="text-xs font-medium">加载中的运行时</label>
    <Select :id="fieldId('loading')" v-model="loadingValue" :items="options" :status="loadingStatus" />
  </div>

  <div v-else-if="props.scenario === 'error'" class="flex max-w-sm flex-col gap-2">
    <label :for="fieldId('error')" class="text-xs font-medium">加载失败的框架</label>
    <Select
      :id="fieldId('error')"
      v-model="errorValue"
      :items="options"
      :status="errorStatus"
      error-text="本地 fixture：选项加载失败"
    />
  </div>

  <div v-else-if="props.scenario === 'disabled'" class="flex max-w-sm flex-col gap-2">
    <label :for="fieldId('disabled')" class="text-xs font-medium">禁用运行时</label>
    <Select
      :id="fieldId('disabled')"
      v-model="disabledValue"
      :items="options"
      :status="readyStatus"
      disabled
      clearable
    />
    <span class="text-xs text-muted-foreground">触发器禁用，清除按钮不渲染。</span>
  </div>

  <div v-else-if="props.scenario === 'no-options'" class="flex max-w-sm flex-col gap-2">
    <label :for="fieldId('no-options')" class="text-xs font-medium">空候选集</label>
    <Select
      :id="fieldId('no-options')"
      v-model="noOptionsValue"
      :items="[]"
      :status="readyStatus"
      placeholder="暂无选项"
    />
    <span class="text-xs text-muted-foreground">可打开触发器核对空内容；组件没有 emptyText prop。</span>
  </div>

  <div v-else-if="props.scenario === 'long-text'" class="flex max-w-sm flex-col gap-2">
    <label :for="fieldId('long-text')" class="text-xs font-medium">长标签</label>
    <Select
      :id="fieldId('long-text')"
      v-model="longValue"
      :items="longOptions"
      :status="readyStatus"
      placeholder="打开查看长文本"
    />
    <output aria-live="polite" class="text-xs text-muted-foreground">model={{ longValue ?? "null" }}</output>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="flex max-w-lg flex-col gap-3">
    <div class="flex flex-wrap gap-2" aria-label="本地 Select 状态命令">
      <Button type="button" variant="outline" size="sm" @click="setPlaygroundState('ready')">正常</Button>
      <Button type="button" variant="outline" size="sm" @click="setPlaygroundState('loading')">模拟加载</Button>
      <Button type="button" variant="outline" size="sm" @click="setPlaygroundState('error')">模拟错误</Button>
      <Button type="button" variant="outline" size="sm" @click="playgroundDisabled = !playgroundDisabled">
        {{ playgroundDisabled ? "启用" : "禁用" }}
      </Button>
      <Button type="button" variant="outline" size="sm" @click="playgroundClearable = !playgroundClearable">
        {{ playgroundClearable ? "关闭清除" : "允许清除" }}
      </Button>
      <Button type="button" variant="outline" size="sm" @click="togglePlaygroundValue">切换 model</Button>
    </div>
    <label :for="fieldId('playground')" class="text-xs font-medium">Select 实验区</label>
    <Select
      :id="fieldId('playground')"
      v-model="playgroundValue"
      :items="options"
      :status="playgroundStatus"
      :disabled="playgroundDisabled"
      :clearable="playgroundClearable"
    />
    <output aria-live="polite" class="text-xs text-muted-foreground">model={{ playgroundValue ?? "null" }}</output>
  </div>
</template>
