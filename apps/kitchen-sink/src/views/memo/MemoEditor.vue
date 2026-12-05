<script setup lang="ts">
import { computed } from "vue";
import { FormShell } from "@geektr.cloud/acrux-ui/actions";
import { Field, FieldError, FieldLabel, FieldTitle } from "@geektr.cloud/acrux-ui/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@geektr.cloud/acrux-ui/ui/input-group";
import { Switch } from "@geektr.cloud/acrux-ui/ui/switch";
import { useMemoStore } from "@/stores/memos";
import { useTypeStore } from "@/stores/types";
import { Textarea } from "@geektr.cloud/acrux-ui/ui/textarea";
import { MultiLineInput, JsonTextArea, Select } from "@geektr.cloud/acrux-ui/fields";
import { Link as LinkIcon } from "@lucide/vue";

const props = defineProps<{ id: string | undefined }>();
const emit = defineEmits<{ (e: "close"): void }>();

const id = computed(() => props.id);
const { useUpsert } = useMemoStore();
const [form, issues, status, submit] = useUpsert(id);

// 分类下拉用缓存集合的全部分类填充。
const { useAll: useAllTypes } = useTypeStore();
const [types, typesStatus] = useAllTypes();
</script>

<template>
  <FormShell
    :title="id ? '编辑 Memo' : '新建 Memo'"
    :status="status"
    :validate="issues.validate"
    :submit="submit"
    @close="emit('close')"
  >
    <Field :data-invalid="issues.errors('title').length > 0">
      <FieldLabel for="title">标题</FieldLabel>
      <InputGroup>
        <InputGroupInput
          id="title"
          v-model="form.title"
          autocomplete="off"
          placeholder="给这条 memo 起个标题"
          @input="issues.ingore('title')"
        />
      </InputGroup>
      <FieldError :errors="issues.errors('title')" />
    </Field>
    <Field :data-invalid="issues.errors('content').length > 0">
      <FieldLabel for="content">内容</FieldLabel>
      <Textarea
        id="content"
        v-model="form.content"
        rows="6"
        placeholder="写点什么..."
        @input="issues.ingore('content')"
      />
      <FieldError :errors="issues.errors('content')" />
    </Field>
    <Field :data-invalid="issues.errors('link').length > 0">
      <FieldLabel for="link">链接</FieldLabel>
      <InputGroup>
        <InputGroupAddon>
          <LinkIcon class="size-4" aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          id="link"
          v-model="form.link"
          type="url"
          autocomplete="off"
          placeholder="https://example.com"
          @input="issues.ingore('link')"
        />
      </InputGroup>
      <FieldError :errors="issues.errors('link')" />
    </Field>
    <Field>
      <FieldLabel for="typeId">分类</FieldLabel>
      <Select
        id="typeId"
        v-model="form.typeId"
        :items="types"
        :status="typesStatus"
        :transform-fn="(t) => ({ value: t.id, label: t.name || t.id.slice(0, 8) })"
        placeholder="未分类"
        clearable
      />
    </Field>
    <Field>
      <FieldTitle>标签</FieldTitle>
      <MultiLineInput v-model="form.tags" placeholder="如 idea / work" add-text="添加标签" />
    </Field>
    <Field :data-invalid="issues.errors('metadata').length > 0">
      <FieldLabel for="metadata">元数据 (JSON)</FieldLabel>
      <JsonTextArea
        id="metadata"
        v-model="form.metadata"
        @input="issues.ingore('metadata')"
        @update:invalid="issues.set('metadata', $event ? ['JSON 格式无效'] : [])"
      />
      <FieldError :errors="issues.errors('metadata')" />
    </Field>
    <Field orientation="horizontal" class="flex items-center justify-between">
      <FieldLabel for="pinned">置顶</FieldLabel>
      <Switch id="pinned" v-model="form.pinned" />
    </Field>
    <Field orientation="horizontal" class="flex items-center justify-between">
      <FieldLabel for="archived">归档</FieldLabel>
      <Switch id="archived" v-model="form.archived" />
    </Field>
  </FormShell>
</template>
