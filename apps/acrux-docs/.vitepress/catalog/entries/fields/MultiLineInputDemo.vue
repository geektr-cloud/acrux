<script setup lang="ts">
import { ref } from "vue";
import { MultiLineInput } from "@geektr.cloud/acrux-ui/fields";

const props = defineProps<{ scenario: string }>();
const emptyValue = ref<string[]>([]);
const multipleValue = ref<string[]>(["第一行：需求", "第二行：验收标准", "第三行：发布说明"]);
const addRemoveValue = ref<string[]>(["保留这一行"]);
const enterValue = ref<string[]>(["在此按 Enter", "已有下一行"]);
const backspaceValue = ref<string[]>(["焦点会回到这一行行尾", ""]);
const disabledValue = ref<string[]>(["不可编辑", "也不能删除"]);

const rowLabel = (index: number) => `本地命令第 ${index + 1} 行`;
const removeLabel = (index: number) => `删除本地命令第 ${index + 1} 行`;
</script>

<template>
  <div v-if="props.scenario === 'empty'" class="flex flex-col gap-2">
    <MultiLineInput v-model="emptyValue" placeholder="输入第一行" add-text="添加第一行" />
    <output aria-live="polite" class="text-xs text-muted-foreground">行数：{{ emptyValue.length }}</output>
  </div>

  <div v-else-if="props.scenario === 'multiple'" class="flex flex-col gap-2">
    <MultiLineInput v-model="multipleValue" placeholder="输入内容" />
    <output aria-live="polite" class="text-xs text-muted-foreground">{{ multipleValue.length }} 行</output>
  </div>

  <div v-else-if="props.scenario === 'add-remove'" class="flex flex-col gap-2">
    <MultiLineInput
      v-model="addRemoveValue"
      placeholder="新命令"
      add-text="新增一行"
      :row-label="rowLabel"
      :remove-label="removeLabel"
    />
    <output aria-live="polite" class="text-xs text-muted-foreground">{{ addRemoveValue }}</output>
  </div>

  <div v-else-if="props.scenario === 'enter'" class="flex flex-col gap-2">
    <p class="text-xs text-muted-foreground">聚焦第一行并按 Enter；新行获得焦点，且不会提交表单。</p>
    <MultiLineInput v-model="enterValue" />
    <output aria-live="polite" class="text-xs text-muted-foreground">当前 {{ enterValue.length }} 行</output>
  </div>

  <div v-else-if="props.scenario === 'backspace'" class="flex flex-col gap-2">
    <p class="text-xs text-muted-foreground">聚焦第二个空行并按 Backspace；该 row 被删除，焦点回到上一行。</p>
    <MultiLineInput v-model="backspaceValue" />
    <output aria-live="polite" class="text-xs text-muted-foreground">当前 {{ backspaceValue.length }} 行</output>
  </div>

  <div v-else-if="props.scenario === 'disabled'" class="flex flex-col gap-2">
    <MultiLineInput v-model="disabledValue" disabled add-text="不可添加" />
    <span class="text-xs text-muted-foreground">所有输入与按钮均不可用。</span>
  </div>
</template>
