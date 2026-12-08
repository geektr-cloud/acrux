<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { CircleCheck } from "@lucide/vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Label } from "@geektr.cloud/acrux-ui/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@geektr.cloud/acrux-ui/ui/select";

const props = defineProps<{ scenario: string }>();
const frameworkOptions = [
  { value: "vue", label: "Vue" },
  { value: "nuxt", label: "Nuxt" },
  { value: "vite", label: "Vite" },
] as const;
const runtimeOptions = [
  { value: "node", label: "Node.js" },
  { value: "workers", label: "Cloudflare Workers" },
] as const;
const scrollOptions = Array.from({ length: 12 }, (_, index) => ({
  value: `option-${index + 1}`,
  label: `固定选项 ${index + 1}`,
}));

const compositionValue = ref("vue");
const playgroundValue = ref("vue");
const playgroundOpen = ref(false);
const playgroundLabel = computed(
  () => frameworkOptions.find((option) => option.value === playgroundValue.value)?.label ?? "未选择",
);

const compositionTriggerId = useId();
const defaultSizeTriggerId = useId();
const smallSizeTriggerId = useId();
const emptyTriggerId = useId();
const disabledTriggerId = useId();
const disabledItemTriggerId = useId();
const scrollTriggerId = useId();
const playgroundTriggerId = useId();
</script>

<template>
  <div v-if="props.scenario === 'composition'" class="grid w-56 gap-2">
    <Label :for="compositionTriggerId">开发栈</Label>
    <Select v-model="compositionValue">
      <SelectTrigger :id="compositionTriggerId" class="w-full">
        <SelectValue placeholder="选择开发栈" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>前端工具</SelectLabel>
          <SelectItem v-for="option in frameworkOptions" :key="option.value" :value="option.value">
            {{ option.label }}
            <template #indicator-icon><CircleCheck aria-hidden="true" /></template>
          </SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>运行环境</SelectLabel>
          <SelectItem v-for="option in runtimeOptions" :key="option.value" :value="option.value">
            {{ option.label }}
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  </div>
  <div v-else-if="props.scenario === 'sizes'" class="flex flex-wrap items-end gap-5">
    <div class="grid w-48 gap-2">
      <Label :for="defaultSizeTriggerId">默认尺寸</Label>
      <Select default-value="vue">
        <SelectTrigger :id="defaultSizeTriggerId" class="w-full"><SelectValue placeholder="请选择" /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="option in frameworkOptions" :key="option.value" :value="option.value">{{
            option.label
          }}</SelectItem>
        </SelectContent>
      </Select>
    </div>
    <div class="grid w-48 gap-2">
      <Label :for="smallSizeTriggerId">紧凑尺寸</Label>
      <Select default-value="nuxt">
        <SelectTrigger :id="smallSizeTriggerId" size="sm" class="w-full"
          ><SelectValue placeholder="请选择"
        /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="option in frameworkOptions" :key="option.value" :value="option.value">{{
            option.label
          }}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  </div>
  <div v-else-if="props.scenario === 'states'" class="flex flex-wrap items-end gap-5">
    <div class="grid w-44 gap-2">
      <Label :for="emptyTriggerId">空值占位</Label>
      <Select>
        <SelectTrigger :id="emptyTriggerId" class="w-full"><SelectValue placeholder="尚未选择" /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="option in frameworkOptions" :key="option.value" :value="option.value">{{
            option.label
          }}</SelectItem>
        </SelectContent>
      </Select>
    </div>
    <div class="grid w-44 gap-2">
      <Label :for="disabledTriggerId">整体禁用</Label>
      <Select default-value="vue" disabled>
        <SelectTrigger :id="disabledTriggerId" class="w-full"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="vue">Vue</SelectItem></SelectContent>
      </Select>
    </div>
    <div class="grid w-44 gap-2">
      <Label :for="disabledItemTriggerId">禁用选项</Label>
      <Select>
        <SelectTrigger :id="disabledItemTriggerId" class="w-full"><SelectValue placeholder="打开查看" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="vue">Vue</SelectItem>
          <SelectItem value="nuxt" disabled>Nuxt（不可用）</SelectItem>
        </SelectContent>
      </Select>
    </div>
  </div>
  <div v-else-if="props.scenario === 'scroll'" class="grid w-56 gap-2">
    <Label :for="scrollTriggerId">长列表</Label>
    <Select default-value="option-1">
      <SelectTrigger :id="scrollTriggerId" class="w-full"><SelectValue placeholder="选择选项" /></SelectTrigger>
      <SelectContent position="popper" :style="{ maxHeight: '10rem' }">
        <SelectGroup>
          <SelectLabel>滚动区域</SelectLabel>
          <SelectItem v-for="option in scrollOptions" :key="option.value" :value="option.value">{{
            option.label
          }}</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
    <p class="text-muted-foreground text-xs">打开列表并滚动，Content 内置的上下按钮会按可用滚动状态显示。</p>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="grid max-w-md gap-3">
    <div class="grid w-56 gap-2">
      <Label :for="playgroundTriggerId">受控框架</Label>
      <Select v-model="playgroundValue" v-model:open="playgroundOpen">
        <SelectTrigger :id="playgroundTriggerId" class="w-full"><SelectValue placeholder="未选择" /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="option in frameworkOptions" :key="option.value" :value="option.value">{{
            option.label
          }}</SelectItem>
        </SelectContent>
      </Select>
    </div>
    <p class="text-muted-foreground text-xs">
      当前值：{{ playgroundLabel }}；{{ playgroundOpen ? "已打开" : "已关闭" }}
    </p>
    <div class="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" @click="playgroundValue = 'nuxt'">选择 Nuxt</Button>
      <Button type="button" variant="outline" size="sm" @click="playgroundValue = ''">清空值</Button>
      <Button type="button" variant="secondary" size="sm" @click="playgroundOpen = true">打开选项</Button>
    </div>
  </div>
</template>
