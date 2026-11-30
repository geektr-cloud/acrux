<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from "vue";
import { Text } from "@acrux/ui/base";
import { Button } from "@acrux/ui/ui/button";
import { Input } from "@acrux/ui/ui/input";
import { Label } from "@acrux/ui/ui/label";
import type { AuthLoginEmits, AuthLoginProps, AuthLoginSlots, AuthLoginSubmitPayload } from "../types";

const props = withDefaults(defineProps<AuthLoginProps>(), {
  username: "",
  password: "",
  loading: false,
  disabled: false,
  error: null,
  title: "登录",
  description: "使用用户名和密码登录",
  usernameLabel: "用户名",
  passwordLabel: "密码",
  submitLabel: "登录",
  loadingLabel: "登录中…",
  providersLabel: "或使用第三方账号",
  separatorLabel: "或",
  name: "auth",
  providers: () => [],
});

const emit = defineEmits<AuthLoginEmits>();
defineSlots<AuthLoginSlots>();

const username = defineModel<string>("username", { default: "" });
const password = defineModel<string>("password", { default: "" });

const uid = useId();
const usernameId = computed(() => `${props.name}-${uid}-username`);
const passwordId = computed(() => `${props.name}-${uid}-password`);
const errorId = computed(() => `${props.name}-${uid}-error`);
const errorMessage = computed(() => props.error ?? "");
const isBusy = computed(() => props.loading || props.disabled);
const errorContainer = ref<HTMLElement | null>(null);

const focusError = async () => {
  await nextTick();
  errorContainer.value?.focus();
};

watch(errorMessage, (value, previous) => {
  if (value && !previous) void focusError();
});

onMounted(() => {
  if (errorMessage.value) void focusError();
});

let submitLock = false;

const setUsername = (value: string) => {
  username.value = value;
};

const setPassword = (value: string) => {
  password.value = value;
};

const handleSubmit = () => {
  if (submitLock || isBusy.value) return;
  if (!username.value || !password.value) return;

  submitLock = true;
  const payload: AuthLoginSubmitPayload = {
    username: username.value,
    password: password.value,
  };
  emit("submit", payload);
  // 父组件通常立刻把 loading 设为 true；这个锁只挡住同一事件循环内的重复提交。
  setTimeout(() => {
    submitLock = false;
  }, 0);
};
</script>

<template>
  <div data-slot="auth-login" class="w-full">
    <slot name="before" />

    <section data-slot="card" class="border border-border bg-card p-5 text-card-foreground shadow-sm">
      <slot name="header">
        <header data-slot="header" class="space-y-1">
          <slot name="title">
            <Text variant="h1" class="text-lg font-semibold leading-none tracking-tight">{{ title }}</Text>
          </slot>
          <slot name="description">
            <Text v-if="description" variant="lead" class="text-sm text-muted-foreground">{{ description }}</Text>
          </slot>
        </header>
      </slot>

      <div
        :id="errorId"
        ref="errorContainer"
        data-slot="error"
        :class="errorMessage ? 'mt-4' : undefined"
        role="alert"
        tabindex="-1"
      >
        <slot v-if="errorMessage" name="error" :message="errorMessage">
          <Text class="border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {{ errorMessage }}
          </Text>
        </slot>
      </div>

      <slot name="before-form" />

      <form data-slot="form" class="mt-4 grid gap-3" :aria-busy="isBusy || undefined" @submit.prevent="handleSubmit">
        <slot
          name="username"
          :id="usernameId"
          :field-name="name"
          :value="username"
          :set-value="setUsername"
          :disabled="isBusy"
          :invalid="Boolean(errorMessage)"
        >
          <div data-slot="username-field">
            <Label :for="usernameId" class="text-sm font-medium leading-none">{{ usernameLabel }}</Label>
            <Input
              :id="usernameId"
              v-model="username"
              :name="`${name}-username`"
              :disabled="isBusy"
              :aria-invalid="errorMessage ? 'true' : undefined"
              :aria-describedby="errorMessage ? errorId : undefined"
              type="text"
              autocomplete="username"
              autocapitalize="none"
              spellcheck="false"
              required
              class="mt-1.5 h-9 w-full border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
        </slot>

        <slot
          name="password"
          :id="passwordId"
          :field-name="name"
          :value="password"
          :set-value="setPassword"
          :disabled="isBusy"
          :invalid="Boolean(errorMessage)"
        >
          <div data-slot="password-field">
            <Label :for="passwordId" class="text-sm font-medium leading-none">{{ passwordLabel }}</Label>
            <Input
              :id="passwordId"
              v-model="password"
              :name="`${name}-password`"
              :disabled="isBusy"
              :aria-invalid="errorMessage ? 'true' : undefined"
              :aria-describedby="errorMessage ? errorId : undefined"
              type="password"
              autocomplete="current-password"
              required
              class="mt-1.5 h-9 w-full border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
        </slot>

        <slot name="userpass" :loading="loading" :disabled="isBusy" />

        <slot name="userpass-actions" :loading="loading" :disabled="isBusy">
          <Button
            data-slot="submit"
            type="submit"
            :disabled="isBusy"
            class="inline-flex h-9 w-full items-center justify-center border border-primary bg-primary px-3 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {{ loading ? loadingLabel : submitLabel }}
          </Button>
        </slot>
      </form>

      <slot name="after-form" />

      <section v-if="providers.length > 0" data-slot="providers" class="mt-5" :aria-label="providersLabel">
        <slot name="separator">
          <div data-slot="separator" class="flex items-center gap-3" role="separator" aria-orientation="horizontal">
            <span class="h-px flex-1 bg-border" aria-hidden="true" />
            <Text as="span" variant="small" class="text-xs uppercase tracking-wide text-muted-foreground">
              {{ separatorLabel }}
            </Text>
            <span class="h-px flex-1 bg-border" aria-hidden="true" />
          </div>
        </slot>

        <slot name="providers">
          <Text variant="list" data-slot="provider-list" role="list" class="mt-3 ml-0 grid list-none gap-2 [&>li]:mt-0">
            <li v-for="(provider, index) in providers" :key="provider.id">
              <slot name="provider" :provider="provider" :index="index">
                <a
                  :href="provider.href"
                  data-slot="provider-link"
                  class="inline-flex h-9 w-full items-center justify-center gap-2 border border-input bg-background px-3 text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <svg
                    aria-hidden="true"
                    class="size-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="square"
                  >
                    <path d="M7 17 17 7M9 7h8v8" />
                  </svg>
                  <Text as="span" class="text-sm">{{ provider.label }}</Text>
                </a>
              </slot>
            </li>
          </Text>
        </slot>
      </section>

      <slot name="footer" />
    </section>

    <slot name="after" />
  </div>
</template>
