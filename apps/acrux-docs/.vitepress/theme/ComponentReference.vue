<script setup lang="ts">
import { defineComponent, h } from "vue";
import { defineAsyncView } from "@geektr.cloud/acrux-ui/display";
import { getComponentDescriptor } from "../catalog";
import type { ComponentGroup } from "../catalog";
import ReferenceEntryContent from "./ReferenceEntryContent.vue";

const props = defineProps<{ group: ComponentGroup; component: string }>();
const descriptor = getComponentDescriptor(props.group, props.component);

const AsyncEntry = defineAsyncView(
  async () => {
    const { default: entry } = await descriptor.load();
    return {
      default: defineComponent({
        name: "ResolvedReferenceEntry",
        setup() {
          return () => h(ReferenceEntryContent, { descriptor, entry });
        },
      }),
    };
  },
  {
    loadingText: "组件参考加载中…",
    errorText: "组件参考加载失败",
  },
);
</script>

<template>
  <AsyncEntry />
</template>
