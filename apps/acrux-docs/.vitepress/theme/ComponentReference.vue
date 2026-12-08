<script setup lang="ts">
import { defineComponent, h } from "vue";
import { defineAsyncView } from "@geektr.cloud/acrux-ui/display";
import { acruxUiReleaseLine, componentKey, getComponentDescriptor } from "../catalog";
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
  <p class="component-reference-summary">
    本页帮助你在 Vue 应用中使用 {{ descriptor.title }}：核对公共契约、选择安装方式，并验证组件的语义状态。
  </p>
  <p class="component-reference-key">
    <code>{{ componentKey(descriptor.group, descriptor.id) }}</code>
    <span aria-hidden="true">·</span>
    发布线 {{ acruxUiReleaseLine }}
  </p>
  <AsyncEntry />
</template>
