<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { computed, getCurrentInstance, useAttrs } from "vue";
import { FileX, Inbox, Plus, RotateCcw } from "@lucide/vue";
import { cn } from "cn";
import { Button } from "../../ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "../../ui/empty";
import { Skeleton } from "../../ui/skeleton";
import { Text } from "../base";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    title: string;
    description?: string;
    loading?: boolean;
    error?: unknown;
    items?: unknown[] | null;
    class?: HTMLAttributes["class"];
    createLabel?: string;
    refreshLabel?: string;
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
    items: undefined,
    class: undefined,
    createLabel: "新建",
    refreshLabel: "刷新",
    retryLabel: "重试",
    loadingLabel: "加载中",
    emptyTitle: "暂无数据",
    emptyDescription: undefined,
    errorTitle: "获取失败",
  },
);

const emit = defineEmits<{
  create: [];
  retry: [];
}>();

const attrs = useAttrs();
const instance = getCurrentInstance();

const hasError = computed(() => Boolean(props.error));
const isEmpty = computed(() => props.items?.length === 0);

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
const hasListener = (name: "create" | "retry") => {
  const suffix = `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
  const listener = instance?.vnode.props?.[`on${suffix}`];
  return Array.isArray(listener) ? listener.length > 0 : typeof listener === "function";
};
</script>

<template>
  <section
    v-bind="attrs"
    data-slot="page-entry"
    :aria-busy="loading ? 'true' : undefined"
    :class="cn('mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4 px-4 py-8', props.class)"
  >
    <header data-slot="page-entry-header" class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div class="min-w-0 flex-1">
        <Text variant="h1" class="text-2xl font-semibold break-words text-balance">{{ title }}</Text>
        <Text v-if="description" variant="lead" class="mt-1 text-sm break-words text-muted-foreground">
          {{ description }}
        </Text>
      </div>
      <div
        v-if="$slots.actions || hasListener('create') || (hasListener('retry') && !loading && !hasError)"
        class="flex min-w-0 flex-wrap items-center justify-end gap-2"
      >
        <slot name="actions" />
        <span
          v-if="$slots.actions && (hasListener('create') || (hasListener('retry') && !loading && !hasError))"
          class="mx-1 h-6 w-px bg-border"
          aria-hidden="true"
        />
        <Button
          v-if="hasListener('retry') && !loading && !hasError"
          variant="secondary"
          size="icon"
          :aria-label="refreshLabel"
          :title="refreshLabel"
          @click="emit('retry')"
        >
          <RotateCcw aria-hidden="true" />
        </Button>
        <Button
          v-if="hasListener('create')"
          size="icon"
          :aria-label="createLabel"
          :title="createLabel"
          @click="emit('create')"
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>
    </header>

    <div v-if="loading" data-slot="page-entry-loading" class="min-w-0">
      <span role="status" class="sr-only">{{ loadingLabel }}</span>
      <slot name="skeleton">
        <div aria-hidden="true" class="flex flex-col gap-2">
          <Skeleton class="h-9 w-full" />
          <Skeleton v-for="i in 3" :key="i" class="h-12 w-full" />
        </div>
      </slot>
    </div>

    <div v-else-if="hasError" data-slot="page-entry-error" role="alert" class="min-w-0">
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
          <EmptyContent v-if="hasListener('retry')">
            <Button variant="secondary" @click="emit('retry')">
              <RotateCcw aria-hidden="true" />
              {{ retryLabel }}
            </Button>
          </EmptyContent>
        </Empty>
      </slot>
    </div>

    <div v-else-if="isEmpty" data-slot="page-entry-empty" class="min-w-0">
      <slot name="empty">
        <Empty class="py-16">
          <EmptyHeader>
            <EmptyMedia>
              <Inbox class="size-10 text-muted-foreground" aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{{ emptyTitle }}</EmptyTitle>
            <EmptyDescription v-if="emptyDescription">{{ emptyDescription }}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent v-if="hasListener('create')">
            <Button variant="secondary" @click="emit('create')">
              <Plus aria-hidden="true" />
              {{ createLabel }}
            </Button>
          </EmptyContent>
        </Empty>
      </slot>
    </div>

    <div v-else data-slot="page-entry-content" class="min-w-0">
      <slot />
    </div>
  </section>
</template>
