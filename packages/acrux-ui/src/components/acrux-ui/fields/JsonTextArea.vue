<script setup lang="ts">
import { computed, ref, useAttrs, useId, watch, type HTMLAttributes } from "vue";
import { Textarea } from "../../ui/textarea";
import { Text } from "../base";
import { cn } from "cn";

defineOptions({ name: "JsonTextArea", inheritAttrs: false });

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

// The textarea is the control root: native attrs (aria-*, data-*, listeners) land there, class merges on the wrapper.
const attrs = useAttrs();
const generatedId = useId();
const fieldId = computed(() => props.id ?? `${generatedId}-json`);
const errorId = computed(() => `${fieldId.value}-error`);
const invalid = ref(false);

type AriaInvalid = boolean | "true" | "false" | "grammar" | "spelling";

// External aria-describedby is merged with the generated error id.
const describedBy = computed(() => {
  const external = attrs["aria-describedby"];
  const ids = [typeof external === "string" ? external : undefined, invalid.value ? errorId.value : undefined].filter(
    (id): id is string => typeof id === "string" && id.length > 0,
  );
  return ids.length > 0 ? ids.join(" ") : undefined;
});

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

const stringify = (value: unknown) => JSON.stringify(value ?? null, null, 2) ?? "null";
const text = ref(stringify(model.value));

watch(model, (value) => {
  // Skip if our current text already represents this value (user is mid-edit).
  try {
    if (JSON.stringify(JSON.parse(text.value)) === JSON.stringify(value)) return;
  } catch {
    // Text is currently invalid — always sync.
  }
  text.value = stringify(value);
  invalid.value = false;
  emit("update:invalid", false);
});

const onInput = (event: Event) => {
  const raw = (event.target as HTMLTextAreaElement).value;
  text.value = raw;
  try {
    model.value = JSON.parse(raw) as unknown;
    invalid.value = false;
    emit("update:invalid", false);
  } catch {
    // Keep the last valid value upstream; only flag the draft as unparseable.
    invalid.value = true;
    emit("update:invalid", true);
  }
};
</script>

<template>
  <div data-slot="json-textarea" :class="cn('flex min-w-0 flex-col gap-1', props.class)">
    <Textarea
      :id="fieldId"
      v-bind="attrs"
      :value="text"
      :disabled="disabled"
      :aria-invalid="invalidState"
      :aria-describedby="describedBy"
      class="font-mono text-xs"
      spellcheck="false"
      @input="onInput"
    />
    <Text v-if="invalid" :id="errorId" data-slot="json-textarea-error" class="text-destructive text-xs">
      <slot name="error">{{ invalidText }}</slot>
    </Text>
  </div>
</template>
