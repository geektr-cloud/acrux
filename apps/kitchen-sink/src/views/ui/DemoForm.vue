<script setup lang="ts">
import { computed, ref } from "vue";
import { Text } from "@acrux/ui/base";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet, FieldTitle } from "@acrux/ui/ui/field";
import { Input } from "@acrux/ui/ui/input";
import { Button } from "@acrux/ui/ui/button";
import { JsonTextArea, MultiLineInput } from "@acrux/ui/fields";
import { useAsyncState } from "@acrux/core";

const props = defineProps<{ id: string | undefined }>();
const emit = defineEmits<{ close: [] }>();

const name = ref(props.id ? `示例记录 ${props.id}` : "");
const tags = ref<string[]>(["示例", "acrux-ui"]);
const payload = ref<unknown>({ enabled: true, note: "模态内的 JSON 字段" });
const [, status, submit] = useAsyncState(async (): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 400));
}, undefined);

const saveErrorText = computed(() => (status.error instanceof Error ? status.error.message : "未知错误"));

const save = async () => {
  await submit();
  // VueUse 的 useAsyncState 会吞掉异常并写入 status.error，只能靠它判断成败。
  if (status.error) return;
  emit("close");
};
</script>

<template>
  <FieldSet class="w-md">
    <FieldLegend>{{ id ? "编辑" : "新建" }}示例记录</FieldLegend>
    <FieldGroup>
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
    </FieldGroup>
  </FieldSet>
  <Text v-if="status.error" variant="body" role="alert" class="mt-2 text-xs text-destructive"
    >保存失败：{{ saveErrorText }}</Text
  >
  <div class="mt-4 flex justify-end gap-2">
    <Button :disabled="status.loading" @click="save">{{ status.loading ? "保存中…" : "保存" }}</Button>
    <Button variant="secondary" :disabled="status.loading" @click="emit('close')">取消</Button>
  </div>
</template>
