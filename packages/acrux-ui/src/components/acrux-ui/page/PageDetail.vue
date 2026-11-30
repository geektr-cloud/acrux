<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { computed, getCurrentInstance, useAttrs } from "vue";
import type { RouteLocationRaw } from "vue-router";
import { FileX, Inbox, RotateCcw } from "@lucide/vue";
import { cn } from "cn";
import { Button } from "../../ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "../../ui/empty";
import { Skeleton } from "../../ui/skeleton";
import { Text } from "../base";
import BackButton from "./BackButton.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    title: string;
    description?: string;
    loading?: boolean;
    error?: unknown;
    empty?: boolean;
    class?: HTMLAttributes["class"];
    backTo?: RouteLocationRaw;
    backLabel?: string;
    retryLabel?: string;
    loadingLabel?: string;
    emptyTitle?: string;
    emptyDescription?: string;
    errorTitle?: string;
  }>(),
  {
    description: undefined,
    loading: false,
    error: undefined,
    empty: false,
    class: undefined,
    backTo: undefined,
    backLabel: undefined,
    retryLabel: "重试",
    loadingLabel: "加载中",
    emptyTitle: "暂无数据",
    emptyDescription: undefined,
    errorTitle: "获取失败",
  },
);

const emit = defineEmits<{
  retry: [];
}>();

const attrs = useAttrs();
const instance = getCurrentInstance();

const hasError = computed(() => Boolean(props.error));

const errorMessage = computed(() => {
  const value = props.error;
  if (value == null) return "";
  if (value instanceof Error) return value.message;
  if (typeof value === "string") return value;
  if (typeof value === "object" && "message" in value && typeof value.message === "string") {
    return value.message;
  }
  return String(value);
});

// Declared emits are filtered out of useAttrs(), so read the raw vnode props.
const hasRetry = () => {
  const listener = instance?.vnode.props?.onRetry;
  return Array.isArray(listener) ? listener.length > 0 : typeof listener === "function";
};
</script>

<template>
  <section
    v-bind="attrs"
    data-slot="page-detail"
    :aria-busy="loading ? 'true' : undefined"
    :class="cn('mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4 px-4 py-8', props.class)"
  >
    <header data-slot="page-detail-header" class="flex flex-col gap-3">
      <BackButton class="self-start" :to="backTo" :label="backLabel" />
      <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div class="min-w-0 flex-1">
          <Text variant="h1" class="text-2xl font-semibold break-words text-balance">{{ title }}</Text>
          <Text v-if="description" variant="lead" class="mt-1 text-sm break-words text-muted-foreground">
            {{ description }}
          </Text>
        </div>
        <div
          v-if="$slots.actions || (hasRetry() && !loading && !hasError)"
          class="flex min-w-0 flex-wrap items-center justify-end gap-2"
        >
          <slot name="actions" />
          <span
            v-if="$slots.actions && hasRetry() && !loading && !hasError"
            class="mx-1 h-6 w-px bg-border"
            aria-hidden="true"
          />
          <Button
            v-if="hasRetry() && !loading && !hasError"
            variant="secondary"
            size="icon"
            :aria-label="retryLabel"
            :title="retryLabel"
            @click="emit('retry')"
          >
            <RotateCcw aria-hidden="true" />
          </Button>
        </div>
      </div>
    </header>

    <div v-if="loading" data-slot="page-detail-loading" class="min-w-0">
      <span role="status" class="sr-only">{{ loadingLabel }}</span>
      <slot name="skeleton">
        <div aria-hidden="true" class="flex flex-col gap-2">
          <Skeleton class="h-8 w-1/3" />
          <Skeleton v-for="i in 4" :key="i" class="h-5 w-full" />
        </div>
      </slot>
    </div>

    <div v-else-if="hasError" data-slot="page-detail-error" role="alert" class="min-w-0">
      <slot name="error">
        <Empty class="py-16">
          <EmptyHeader>
            <EmptyMedia>
              <FileX class="size-10 text-muted-foreground" aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{{ errorTitle }}</EmptyTitle>
            <EmptyDescription v-if="errorMessage" class="text-destructive">
              {{ errorMessage }}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent v-if="hasRetry()">
            <Button variant="secondary" @click="emit('retry')">
              <RotateCcw aria-hidden="true" />
              {{ retryLabel }}
            </Button>
          </EmptyContent>
        </Empty>
      </slot>
    </div>

    <div v-else-if="empty" data-slot="page-detail-empty" class="min-w-0">
      <slot name="empty">
        <Empty class="py-16">
          <EmptyHeader>
            <EmptyMedia>
              <Inbox class="size-10 text-muted-foreground" aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{{ emptyTitle }}</EmptyTitle>
            <EmptyDescription v-if="emptyDescription">{{ emptyDescription }}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </slot>
    </div>

    <div v-else data-slot="page-detail-content" class="min-w-0">
      <slot />
    </div>
  </section>
</template>
