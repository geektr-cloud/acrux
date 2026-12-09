<script setup lang="ts">
import { ref } from "vue";
import { AuthLogin } from "@geektr.cloud/acrux-ui/auth";
import type { AuthLoginProvider, AuthLoginSubmitPayload } from "@geektr.cloud/acrux-ui/auth";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();

const username = ref("docs-user");
const password = ref("fixture-password");
const lastSubmit = ref("");
const providers: AuthLoginProvider[] = [
  { id: "fixture-oidc", label: "Fixture OIDC", href: "#fixture-oidc" },
  { id: "fixture-access", label: "Fixture Access", href: "#fixture-access" },
];

const recordSubmit = (payload: AuthLoginSubmitPayload) => {
  lastSubmit.value = JSON.stringify(payload);
};
</script>

<template>
  <div v-if="props.scenario === 'submit'" class="grid gap-3">
    <AuthLogin v-model:username="username" v-model:password="password" @submit="recordSubmit" />
    <output class="text-xs break-all text-muted-foreground">
      {{ lastSubmit || "提交后在此显示本地 payload；不会调用 fetch。" }}
    </output>
  </div>

  <AuthLogin
    v-else-if="props.scenario === 'loading'"
    username="docs-user"
    password="fixture-password"
    loading
    loading-label="固定加载中…"
  />

  <AuthLogin
    v-else-if="props.scenario === 'disabled'"
    username="docs-user"
    password="fixture-password"
    disabled
    submit-label="登录已禁用"
  />

  <AuthLogin
    v-else-if="props.scenario === 'error'"
    username="docs-user"
    password="wrong-fixture-password"
    error="固定 fixture：用户名或密码错误"
  />

  <div v-else-if="props.scenario === 'providers'" class="grid gap-3">
    <AuthLogin username="docs-user" password="fixture-password" :providers="providers">
      <template #provider="{ provider, index }">
        <Button as-child variant="outline" class="w-full">
          <a :href="provider.href">{{ index + 1 }}. {{ provider.label }}（自定义 provider slot）</a>
        </Button>
      </template>
      <template #footer>
        <p class="mt-4 text-xs text-muted-foreground">footer slot：链接只指向本页 fixture 锚点。</p>
      </template>
    </AuthLogin>
  </div>

  <div v-else class="grid gap-3">
    <AuthLogin v-model:username="username" v-model:password="password" @submit="recordSubmit">
      <template #title>
        <h2 class="text-lg font-semibold">自定义 title slot</h2>
      </template>
      <template #description>
        <p class="text-sm text-muted-foreground">description slot 保留固定本地说明。</p>
      </template>
      <template #before-form>
        <p class="mt-4 text-xs text-muted-foreground">before-form slot：不替换表单字段。</p>
      </template>
      <template #userpass-actions="{ loading, disabled }">
        <Button type="submit" class="w-full" :disabled="disabled">
          {{ loading ? "自定义提交中…" : "自定义 userpass-actions 提交" }}
        </Button>
      </template>
      <template #footer>
        <p class="mt-4 text-xs text-muted-foreground">footer slot：提交逻辑仍由外层 @submit 接收。</p>
      </template>
    </AuthLogin>
    <output class="text-xs break-all text-muted-foreground">
      {{ lastSubmit || "自定义提交按钮仍会发出同一 submit payload。" }}
    </output>
  </div>
</template>
