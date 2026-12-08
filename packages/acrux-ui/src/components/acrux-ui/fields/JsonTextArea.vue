<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import SerializedTextArea from "./SerializedTextArea.vue";
import type { SerializedTextCodec } from "./serializedText";

defineOptions({ name: "JsonTextArea" });

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
    class?: HTMLAttributes["class"];
    id?: string;
    invalidText?: string;
  }>(),
  {
    disabled: false,
    class: undefined,
    id: undefined,
    invalidText: "JSON 格式无效",
  },
);

const model = defineModel<unknown>();
const emit = defineEmits<{ "update:invalid": [invalid: boolean] }>();

const jsonCodec: SerializedTextCodec<unknown> = {
  format: (value) => JSON.stringify(value ?? null, null, 2) ?? "null",
  parse: (text) => JSON.parse(text) as unknown,
};
</script>

<template>
  <SerializedTextArea
    v-model="model"
    :codec="jsonCodec"
    :disabled="disabled"
    :class="props.class"
    :id="id"
    :invalid-text="invalidText"
    root-data-slot="json-textarea"
    @update:invalid="emit('update:invalid', $event)"
  >
    <template #error
      ><slot name="error">{{ invalidText }}</slot></template
    >
  </SerializedTextArea>
</template>
