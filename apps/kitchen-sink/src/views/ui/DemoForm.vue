<script setup lang="ts">
import { ref } from "vue";
import { FormShell } from "@geektr.cloud/acrux-ui/actions";
import { Field, FieldLabel, FieldTitle } from "@geektr.cloud/acrux-ui/ui/field";
import { Input } from "@geektr.cloud/acrux-ui/ui/input";
import { JsonTextArea, MultiLineInput, SerializedTextArea } from "@geektr.cloud/acrux-ui/fields";
import type { SerializedTextCodec } from "@geektr.cloud/acrux-ui/fields";
import { useAsyncState } from "@geektr.cloud/acrux-core";

const props = defineProps<{ id: string | undefined }>();
const emit = defineEmits<{ close: [] }>();

const name = ref(props.id ? `示例记录 ${props.id}` : "");
const tags = ref<string[]>(["示例", "acrux-ui"]);
const payload = ref<unknown>({ enabled: true, note: "模态内的 JSON 字段" });
const priorities = ref([1, 2, 3]);
const numberListCodec: SerializedTextCodec<number[]> = {
  format: (value) => value.join(", "),
  parse: (text) => {
    if (!text.trim()) return [];
    const values = text.split(",").map((part) => Number(part.trim()));
    if (values.some((value) => Number.isNaN(value))) throw new Error("Invalid number");
    return values;
  },
};
const [, status, submit] = useAsyncState(async (): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 400));
}, undefined);
</script>

<template>
  <FormShell :title="id ? '编辑示例记录' : '新建示例记录'" :status="status" :submit="submit" @close="emit('close')">
    <Field>
      <FieldLabel for="demo-form-name">名称</FieldLabel>
      <Input id="demo-form-name" v-model="name" autocomplete="off" placeholder="示例记录名称" />
    </Field>
    <Field>
      <FieldTitle>标签</FieldTitle>
      <MultiLineInput v-model="tags" placeholder="如 demo / example" add-text="添加标签" :disabled="status.loading" />
    </Field>
    <Field>
      <FieldLabel for="demo-form-json">负载 (JSON)</FieldLabel>
      <JsonTextArea id="demo-form-json" v-model="payload" :disabled="status.loading" />
    </Field>
    <Field>
      <FieldLabel for="demo-form-numbers">优先级列表</FieldLabel>
      <SerializedTextArea
        id="demo-form-numbers"
        v-model="priorities"
        :codec="numberListCodec"
        :disabled="status.loading"
        invalid-text="请输入以逗号分隔的数字"
      />
    </Field>
  </FormShell>
</template>
