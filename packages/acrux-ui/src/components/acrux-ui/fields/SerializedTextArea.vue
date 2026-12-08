<script setup lang="ts" generic="T">
import { computed, ref, useAttrs, useId, watch, type HTMLAttributes } from "vue";
import { Textarea } from "../../ui/textarea";
import { cn } from "cn";
import FieldError from "./FieldError.vue";
import { useFieldAccessibility } from "./fieldAccessibility";
import type { SerializedTextCodec } from "./serializedText";

defineOptions({ name: "SerializedTextArea", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    codec: SerializedTextCodec<T>;
    disabled?: boolean;
    class?: HTMLAttributes["class"];
    id?: string;
    invalidText?: string;
    rootDataSlot?: string;
  }>(),
  {
    disabled: false,
    class: undefined,
    id: undefined,
    invalidText: "文本格式无效",
    rootDataSlot: "serialized-textarea",
  },
);

const model = defineModel<T>({ required: true });
const emit = defineEmits<{ "update:invalid": [invalid: boolean] }>();

// Native attrs and listeners belong to the textarea; class only affects the wrapper.
const attrs = useAttrs();
const generatedId = useId();
const fieldId = computed(() => props.id ?? `${generatedId}-serialized`);
const invalid = ref(false);
const { errorId, describedBy } = useFieldAccessibility(
  () => invalid.value,
  () => `${fieldId.value}-error`,
);

type AriaInvalid = boolean | "true" | "false" | "grammar" | "spelling";

const externalInvalid = computed<AriaInvalid | undefined>(() => {
  const value = attrs["aria-invalid"];
  if (
    value === true ||
    value === false ||
    value === "true" ||
    value === "false" ||
    value === "grammar" ||
    value === "spelling"
  ) {
    return value;
  }
  return undefined;
});

const invalidState = computed<AriaInvalid | undefined>(() => (invalid.value ? true : externalInvalid.value));
const text = ref(props.codec.format(model.value));

const setInvalid = (value: boolean) => {
  invalid.value = value;
  emit("update:invalid", value);
};

watch(model, (value) => {
  // Preserve the draft for our own writes and equivalent parent clones.
  try {
    if (props.codec.format(props.codec.parse(text.value)) === props.codec.format(value)) return;
  } catch {
    // An invalid draft always yields to a real external model update.
  }
  text.value = props.codec.format(value);
  setInvalid(false);
});

const onInput = (event: Event) => {
  const raw = (event.target as HTMLTextAreaElement).value;
  text.value = raw;
  try {
    model.value = props.codec.parse(raw);
    setInvalid(false);
  } catch {
    // Keep the last valid value upstream; only flag the local draft as unparseable.
    setInvalid(true);
  }
};
</script>

<template>
  <div :data-slot="rootDataSlot" :class="cn('flex min-w-0 flex-col gap-1', props.class)">
    <Textarea
      :id="fieldId"
      v-bind="attrs"
      :model-value="text"
      :disabled="disabled"
      :aria-invalid="invalidState"
      :aria-describedby="describedBy"
      class="font-mono text-xs"
      spellcheck="false"
      @input="onInput"
    />
    <FieldError v-if="invalid" :id="errorId" :data-slot="`${rootDataSlot}-error`">
      <slot name="error">{{ invalidText }}</slot>
    </FieldError>
  </div>
</template>
