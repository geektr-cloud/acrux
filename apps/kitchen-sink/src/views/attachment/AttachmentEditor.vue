<script setup lang="ts">
import { computed } from "vue";
import { FormShell } from "@geektr.cloud/acrux-ui/actions";
import { Field, FieldError, FieldLabel } from "@geektr.cloud/acrux-ui/ui/field";
import { InputGroup, InputGroupInput } from "@geektr.cloud/acrux-ui/ui/input-group";
import { useAttachmentStore } from "@/stores/attachments";

const props = defineProps<{ id: string | undefined }>();
const emit = defineEmits<{ (e: "close"): void }>();

const id = computed(() => props.id);
const { useUpsert } = useAttachmentStore();
const [form, issues, status, submit] = useUpsert(id);
</script>

<template>
  <FormShell title="重命名附件" :status="status" :validate="issues.validate" :submit="submit" @close="emit('close')">
    <Field :data-invalid="issues.errors('filename').length > 0">
      <FieldLabel for="filename">文件名</FieldLabel>
      <InputGroup>
        <InputGroupInput
          id="filename"
          v-model="form.filename"
          autocomplete="off"
          placeholder="文件名"
          @input="issues.ingore('filename')"
        />
      </InputGroup>
      <FieldError :errors="issues.errors('filename')" />
    </Field>
  </FormShell>
</template>
