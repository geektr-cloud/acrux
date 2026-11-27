<script setup lang="ts">
import { computed } from "vue";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";
import { useAttachmentStore } from "@/stores/attachments";
import { Button } from "@/components/ui/button";

const props = defineProps<{ id: string | undefined }>();
const emit = defineEmits<{ (e: "close"): void }>();

const id = computed(() => props.id);
const { useUpsert } = useAttachmentStore();
const [form, issues, status, submit] = useUpsert(id);

const onSave = async () => {
  if (!(await issues.validate())) return;
  await submit();
  emit("close");
};
</script>

<template>
  <FieldSet class="w-md">
    <FieldLegend>重命名附件</FieldLegend>
    <FieldGroup>
      <Field :data-invalid="issues.errors('filename').length > 0">
        <FieldLabel for="filename">文件名</FieldLabel>
        <InputGroup>
          <InputGroupInput
            id="filename"
            v-model="form.filename"
            autocomplete="off"
            placeholder="文件名"
            @focus="issues.ingore('filename')"
          />
        </InputGroup>
        <FieldError :errors="issues.errors('filename')" />
      </Field>
    </FieldGroup>
  </FieldSet>
  <div class="mt-4 flex justify-end gap-2">
    <Button :disabled="status.loading" @click="onSave">保存</Button>
    <Button variant="secondary" :disabled="status.loading" @click="emit('close')">取消</Button>
  </div>
</template>
