<script setup lang="ts">
import { ref, useId } from "vue";
import { ChoiceGroup, ChoiceItem } from "@geektr.cloud/acrux-ui/fields";

const props = defineProps<{ scenario: string }>();
const idPrefix = useId();
const groupName = (name: string) => `${idPrefix}-${name}`;

const singleValue = ref<string | null>("standard");
const multipleValue = ref<string[]>(["reading"]);
const disabledValue = ref<string | null>("locked");
</script>

<template>
  <div v-if="props.scenario === 'single' || props.scenario === 'single-framed'" class="flex flex-col gap-3">
    <ChoiceGroup
      v-model="singleValue"
      :framed="props.scenario === 'single-framed'"
      :name="groupName('single')"
      aria-label="发布范围"
    >
      <ChoiceItem value="private" label="私有" description="仅自己可见" />
      <ChoiceItem value="standard" label="标准" description="团队可见" />
      <ChoiceItem value="public" label="公开" description="所有人可见" />
    </ChoiceGroup>
    <output aria-live="polite" class="text-xs text-muted-foreground">当前：{{ singleValue ?? "未选择" }}</output>
  </div>

  <div v-else-if="props.scenario === 'multiple'" class="flex flex-col gap-3">
    <ChoiceGroup v-model="multipleValue" multiple framed :name="groupName('multiple')" aria-label="订阅内容">
      <ChoiceItem value="reading" label="阅读" />
      <ChoiceItem value="review" label="评审" />
      <ChoiceItem value="release" label="发布" />
    </ChoiceGroup>
    <output aria-live="polite" class="text-xs text-muted-foreground">
      已选 {{ multipleValue.length }} 项：{{ multipleValue.join("、") || "无" }}
    </output>
  </div>

  <div v-else-if="props.scenario === 'group-disabled'" class="flex flex-col gap-3">
    <ChoiceGroup v-model="disabledValue" disabled :name="groupName('disabled')" aria-label="锁定的发布范围">
      <ChoiceItem value="locked" label="已锁定" description="组禁用" />
      <ChoiceItem value="other" label="其他选项" />
    </ChoiceGroup>
    <span class="text-xs text-muted-foreground">两个原生输入均为 disabled。</span>
  </div>
</template>
