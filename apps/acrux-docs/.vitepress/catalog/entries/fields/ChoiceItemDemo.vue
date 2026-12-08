<script setup lang="ts">
import { ref, useId } from "vue";
import { ChoiceGroup, ChoiceItem } from "@geektr.cloud/acrux-ui/fields";

const props = defineProps<{ scenario: string }>();
const idPrefix = useId();
const groupName = (name: string) => `${idPrefix}-${name}`;

const statesValue = ref<string | null>("selected");
const itemDisabledValue = ref<string[]>(["required", "locked-empty"]);
const customValue = ref<string | null>("quiet");
</script>

<template>
  <ChoiceGroup
    v-if="props.scenario === 'states'"
    v-model="statesValue"
    :name="groupName('states')"
    aria-label="选项状态"
  >
    <ChoiceItem value="selected" label="选中项" description="带勾选图标" />
    <ChoiceItem value="unselected" label="未选中项" description="可点击选择" />
  </ChoiceGroup>

  <div v-else-if="props.scenario === 'item-disabled'" class="flex flex-col gap-3">
    <ChoiceGroup v-model="itemDisabledValue" multiple :name="groupName('item')" aria-label="独立禁用项">
      <ChoiceItem value="required" label="选中且禁用" disabled />
      <ChoiceItem value="locked-empty" label="未选中且禁用" disabled />
      <ChoiceItem value="available" label="可编辑项" />
    </ChoiceGroup>
    <output aria-live="polite" class="text-xs text-muted-foreground">{{ itemDisabledValue.join("、") }}</output>
  </div>

  <ChoiceGroup
    v-else-if="props.scenario === 'custom-slot'"
    v-model="customValue"
    :name="groupName('custom')"
    aria-label="自定义选项内容"
  >
    <ChoiceItem value="quiet">
      <template #default="{ selected, disabled, multiple }">
        <span class="font-medium">安静模式</span>
        <span class="text-muted-foreground">
          · {{ selected ? "已启用" : "未启用" }} / {{ multiple ? "多选" : "单选" }} /
          {{ disabled ? "禁用" : "可用" }}
        </span>
      </template>
    </ChoiceItem>
    <ChoiceItem value="verbose">
      <template #default="{ selected }">
        <span>详细模式 · {{ selected ? "已启用" : "未启用" }}</span>
      </template>
    </ChoiceItem>
  </ChoiceGroup>
</template>
