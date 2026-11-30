<!-- eslint-disable vue/multi-word-component-names -->
<script setup lang="ts">
import type { Component, HTMLAttributes } from "vue";
import { computed } from "vue";
import { cn } from "cn";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "@lucide/vue";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "../../ui/alert";
import { Icon } from "../base";

defineOptions({ name: "Notice", inheritAttrs: false });

type NoticeTone = "info" | "success" | "warning" | "error";

const props = withDefaults(
  defineProps<{
    tone?: NoticeTone;
    title?: string;
    role?: "status" | "alert";
    class?: HTMLAttributes["class"];
  }>(),
  {
    tone: "info",
    title: undefined,
    role: undefined,
    class: undefined,
  },
);

const icons: Record<NoticeTone, Component> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleAlert,
};

// 中性 tone 只靠图标与文案区分，不新增主题 token；error 复用既有 destructive。
const toneClass: Record<NoticeTone, string> = {
  info: "border-border bg-muted/20",
  success: "border-border bg-muted/20",
  warning: "border-border bg-muted/20",
  error: "border-destructive/40 bg-destructive/10",
};

const variant = computed(() => (props.tone === "error" ? "destructive" : "default"));
const resolvedRole = computed(() => props.role ?? (props.tone === "error" ? "alert" : "status"));
const icon = computed(() => icons[props.tone]);
</script>

<template>
  <Alert
    v-bind="$attrs"
    :variant="variant"
    :role="resolvedRole"
    :class="cn(toneClass[tone], 'has-data-[slot=alert-action]:pr-2.5', props.class)"
  >
    <Icon :icon="icon" />
    <AlertTitle v-if="title">{{ title }}</AlertTitle>
    <AlertDescription v-if="$slots.default"><slot /></AlertDescription>
    <AlertAction v-if="$slots.actions" class="static col-start-2 mt-1 flex flex-wrap items-center justify-end gap-1">
      <slot name="actions" />
    </AlertAction>
  </Alert>
</template>
