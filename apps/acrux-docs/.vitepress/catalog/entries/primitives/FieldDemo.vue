<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from "@geektr.cloud/acrux-ui/ui/field";
import { Input } from "@geektr.cloud/acrux-ui/ui/input";

const props = defineProps<{ scenario: string }>();
const id = useId();
const orientations = ["vertical", "horizontal", "responsive"] as const;
const fieldErrors = ["名称不能为空", { message: "名称需至少 2 个字符" }, "名称不能为空", undefined];
const playgroundOrientation = ref<(typeof orientations)[number]>("vertical");
const playgroundError = ref(false);
const playgroundValue = ref("Acrux");
const playgroundDescription = computed(() =>
  playgroundError.value ? `${id}-playground-help ${id}-playground-error` : `${id}-playground-help`,
);

function nextOrientation() {
  const index = orientations.indexOf(playgroundOrientation.value);
  playgroundOrientation.value = orientations[(index + 1) % orientations.length] ?? "vertical";
}
</script>

<template>
  <FieldGroup v-if="props.scenario === 'orientations'" class="w-full max-w-2xl">
    <Field v-for="orientation in orientations" :key="orientation" :orientation="orientation">
      <FieldLabel :for="`${id}-${orientation}`">{{ orientation }} 名称</FieldLabel>
      <FieldContent>
        <Input
          :id="`${id}-${orientation}`"
          :name="`name-${orientation}`"
          :default-value="orientation"
          :aria-describedby="`${id}-${orientation}-help`"
        />
        <FieldDescription :id="`${id}-${orientation}-help`">由 orientation 控制布局。</FieldDescription>
      </FieldContent>
    </Field>
  </FieldGroup>

  <FieldGroup v-else-if="props.scenario === 'structure'" class="w-full max-w-xl">
    <FieldSet>
      <FieldLegend>通知设置</FieldLegend>
      <Field orientation="horizontal">
        <FieldContent>
          <FieldTitle>发布通知</FieldTitle>
          <FieldDescription>FieldTitle 用于非 label 的字段标题。</FieldDescription>
        </FieldContent>
        <Button type="button" variant="outline" size="sm">配置</Button>
      </Field>
    </FieldSet>
    <FieldSeparator>或</FieldSeparator>
    <FieldSet>
      <FieldLegend variant="label">所有者</FieldLegend>
      <Field>
        <FieldLabel :for="`${id}-owner`">显示名称</FieldLabel>
        <Input :id="`${id}-owner`" name="owner" default-value="文档团队" />
      </Field>
    </FieldSet>
    <FieldSeparator />
  </FieldGroup>

  <FieldGroup v-else-if="props.scenario === 'states'" class="w-full max-w-xl">
    <Field :data-invalid="true">
      <FieldLabel :for="`${id}-custom-error`">自定义错误</FieldLabel>
      <Input
        :id="`${id}-custom-error`"
        name="custom-error"
        aria-invalid="true"
        :aria-describedby="`${id}-custom-error-help ${id}-custom-error-message`"
      />
      <FieldDescription :id="`${id}-custom-error-help`">名称用于固定示例列表。</FieldDescription>
      <FieldError :id="`${id}-custom-error-message`">自定义插槽：请输入名称。</FieldError>
    </Field>
    <Field :data-invalid="true">
      <FieldLabel :for="`${id}-error-list`">错误数组</FieldLabel>
      <Input
        :id="`${id}-error-list`"
        name="error-list"
        aria-invalid="true"
        :aria-describedby="`${id}-error-list-message`"
      />
      <FieldError :id="`${id}-error-list-message`" :errors="fieldErrors" />
    </Field>
    <Field data-disabled="true">
      <FieldLabel :for="`${id}-disabled`">禁用字段</FieldLabel>
      <Input :id="`${id}-disabled`" name="disabled-field" default-value="不可编辑" disabled />
      <FieldDescription>原生 disabled 与组样式同时呈现。</FieldDescription>
    </Field>
  </FieldGroup>

  <div v-else-if="props.scenario === 'playground'" class="grid w-full max-w-xl gap-4">
    <Field :orientation="playgroundOrientation" :data-invalid="playgroundError">
      <FieldLabel :for="`${id}-playground`">受控名称 <span aria-hidden="true">*</span></FieldLabel>
      <FieldContent>
        <Input
          :id="`${id}-playground`"
          v-model="playgroundValue"
          name="controlled-name"
          required
          :aria-invalid="playgroundError"
          :aria-describedby="playgroundDescription"
        />
        <FieldDescription :id="`${id}-playground-help`">使用 v-model 编辑固定初始值。</FieldDescription>
        <FieldError v-if="playgroundError" :id="`${id}-playground-error`">示例错误：名称需要修正。</FieldError>
      </FieldContent>
    </Field>
    <div class="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" @click="nextOrientation"
        >方向：{{ playgroundOrientation }}</Button
      >
      <Button
        type="button"
        variant="secondary"
        size="sm"
        :aria-pressed="playgroundError"
        @click="playgroundError = !playgroundError"
      >
        错误：{{ playgroundError ? "开" : "关" }}
      </Button>
    </div>
  </div>
</template>
