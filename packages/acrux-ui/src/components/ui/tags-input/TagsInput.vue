<script setup lang="ts">
import type { TagsInputRootEmits, TagsInputRootProps } from "reka-ui";
import type { HTMLAttributes } from "vue";
import { reactiveOmit } from "@vueuse/core";
import { TagsInputRoot, useForwardPropsEmits } from "reka-ui";
import { cn } from "cn";

const props = defineProps<TagsInputRootProps & { class?: HTMLAttributes["class"] }>();
const emits = defineEmits<TagsInputRootEmits>();

const delegatedProps = reactiveOmit(props, "class");

const forwarded = useForwardPropsEmits(delegatedProps, emits);
</script>

<template>
  <TagsInputRoot
    v-slot="slotProps"
    v-bind="forwarded"
    data-slot="tags-input"
    :class="
      cn(
        'flex flex-wrap gap-2 items-center rounded-none border border-input bg-transparent dark:bg-input/30 px-2 py-1.5 text-xs transition-[color,box-shadow] outline-none data-disabled:cursor-not-allowed data-disabled:bg-muted/30',
        'focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-1',
        'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
        props.class,
      )
    "
  >
    <slot v-bind="slotProps" />
  </TagsInputRoot>
</template>
