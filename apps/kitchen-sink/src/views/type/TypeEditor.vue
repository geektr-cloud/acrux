<script setup lang="ts">
import { computed } from "vue";
import { FormShell } from "@geektr.cloud/acrux-ui/actions";
import { Field, FieldError, FieldLabel } from "@geektr.cloud/acrux-ui/ui/field";
import { InputGroup, InputGroupInput } from "@geektr.cloud/acrux-ui/ui/input-group";
import { useTypeStore } from "@/stores/types";

const props = defineProps<{ id: string | undefined }>();
const emit = defineEmits<{ (e: "close"): void }>();

const id = computed(() => props.id);
const { useUpsert } = useTypeStore();
const [form, issues, status, submit] = useUpsert(id);
</script>

<template>
  <FormShell
    :title="id ? '编辑分类' : '新建分类'"
    :status="status"
    :validate="issues.validate"
    :submit="submit"
    @close="emit('close')"
  >
    <Field :data-invalid="issues.errors('name').length > 0">
      <FieldLabel for="name">名称</FieldLabel>
      <InputGroup>
        <InputGroupInput
          id="name"
          v-model="form.name"
          autocomplete="off"
          placeholder="如 工作 / 灵感"
          @input="issues.ingore('name')"
        />
      </InputGroup>
      <FieldError :errors="issues.errors('name')" />
    </Field>
    <Field :data-invalid="issues.errors('color').length > 0">
      <FieldLabel for="color">颜色</FieldLabel>
      <InputGroup>
        <InputGroupInput
          id="color"
          v-model="form.color"
          type="text"
          autocomplete="off"
          placeholder="如 #f97316 或 orange"
          @input="issues.ingore('color')"
        />
      </InputGroup>
      <FieldError :errors="issues.errors('color')" />
    </Field>
  </FormShell>
</template>
