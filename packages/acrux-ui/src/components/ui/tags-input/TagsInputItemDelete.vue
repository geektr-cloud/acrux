<script setup lang="ts">
import type { TagsInputItemDeleteProps } from "reka-ui";

import type { HTMLAttributes } from "vue";
import { reactiveOmit } from "@vueuse/core";
import { XIcon } from "@lucide/vue";
import { TagsInputItemDelete, useForwardProps } from "reka-ui";
import { cn } from "cn";

const props = defineProps<TagsInputItemDeleteProps & { class?: HTMLAttributes["class"] }>();

const delegatedProps = reactiveOmit(props, "class");

const forwardedProps = useForwardProps(delegatedProps);
</script>

<template>
  <TagsInputItemDelete
    type="button"
    v-bind="forwardedProps"
    data-slot="tags-input-item-delete"
    :class="
      cn(
        'flex bg-transparent mr-1 hover:text-destructive focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 data-disabled:text-muted-foreground',
        props.class,
      )
    "
  >
    <slot>
      <XIcon class="size-4" aria-hidden="true" />
    </slot>
  </TagsInputItemDelete>
</template>
