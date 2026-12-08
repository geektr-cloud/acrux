<script setup lang="ts">
import { onMounted, ref, useId } from "vue";
import { SerializedTextArea } from "@geektr.cloud/acrux-ui/fields";
import type { SerializedTextCodec } from "@geektr.cloud/acrux-ui/fields";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const idPrefix = useId();
const fieldId = (name: string) => `${idPrefix}-${name}`;

const numberListCodec: SerializedTextCodec<number[]> = {
  format: (value) => value.join(", "),
  parse: (text) => {
    if (!text.trim()) return [];
    const values = text.split(",").map((part) => Number(part.trim()));
    if (values.some((value) => Number.isNaN(value))) throw new Error("Invalid number");
    return values;
  },
};

const validValue = ref([1, 2, 3]);
const validInvalid = ref(false);
const invalidValue = ref([1, 2, 3]);
const invalidState = ref(false);
const invalidHost = ref<HTMLElement | null>(null);
const externalValue = ref([1, 2]);
const externalInvalid = ref(false);
const externalHost = ref<HTMLElement | null>(null);
const disabledValue = ref([4, 5, 6]);

const setDraft = (host: HTMLElement | null, value: string) => {
  const control = host?.querySelector("textarea");
  if (!(control instanceof HTMLTextAreaElement)) return;
  control.value = value;
  control.dispatchEvent(new Event("input", { bubbles: true }));
};

onMounted(() => {
  if (props.scenario === "invalid") setDraft(invalidHost.value, "4, bad");
  if (props.scenario === "external-update") setDraft(externalHost.value, "1, bad");
});
</script>

<template>
  <div v-if="props.scenario === 'valid'" class="flex flex-col gap-2">
    <label :for="fieldId('valid')" class="text-xs font-medium">逗号分隔的数字</label>
    <SerializedTextArea
      :id="fieldId('valid')"
      v-model="validValue"
      :codec="numberListCodec"
      invalid-text="请输入以逗号分隔的数字"
      @update:invalid="validInvalid = $event"
    />
    <Button type="button" variant="outline" size="sm" class="w-fit" @click="validValue = [...validValue]">
      父级发送等值 clone
    </Button>
    <output aria-live="polite" class="text-xs text-muted-foreground">
      invalid={{ validInvalid }}；model={{ JSON.stringify(validValue) }}
    </output>
  </div>

  <div v-else-if="props.scenario === 'invalid'" ref="invalidHost" class="flex flex-col gap-2">
    <label :for="fieldId('invalid')" class="text-xs font-medium">保留无效数字草稿</label>
    <SerializedTextArea
      :id="fieldId('invalid')"
      v-model="invalidValue"
      :codec="numberListCodec"
      invalid-text="数字列表包含无法解析的内容"
      @update:invalid="invalidState = $event"
    />
    <output aria-live="polite" class="text-xs text-muted-foreground">
      invalid={{ invalidState }}；model={{ JSON.stringify(invalidValue) }}
    </output>
  </div>

  <div v-else-if="props.scenario === 'external-update'" ref="externalHost" class="flex flex-col gap-2">
    <label :for="fieldId('external')" class="text-xs font-medium">外部值覆盖无效草稿</label>
    <SerializedTextArea
      :id="fieldId('external')"
      v-model="externalValue"
      :codec="numberListCodec"
      invalid-text="数字列表格式无效"
      @update:invalid="externalInvalid = $event"
    />
    <Button type="button" variant="outline" size="sm" class="w-fit" @click="externalValue = [7, 8, 9]">
      载入外部数字列表
    </Button>
    <output aria-live="polite" class="text-xs text-muted-foreground">
      invalid={{ externalInvalid }}；model={{ JSON.stringify(externalValue) }}
    </output>
  </div>

  <div v-else-if="props.scenario === 'disabled'" class="flex flex-col gap-2">
    <label :for="fieldId('disabled')" class="text-xs font-medium">禁用数字列表</label>
    <SerializedTextArea :id="fieldId('disabled')" v-model="disabledValue" :codec="numberListCodec" disabled />
  </div>
</template>
