<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { AuthLogin, sanitizeNext, type AuthLoginProvider, type AuthLoginSubmitPayload } from "@acrux/auth";
import { useAuthStore, AuthLoginError, type AuthProviderInfo } from "@/stores/auth";
import { Button } from "@/components/ui/button";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const loading = ref(false);
const submitError = ref<string | null>(null);

// query 值可能是数组；非字符串一律视为非法 next，由 sanitizeNext 回退到 /。
const next = computed(() => sanitizeNext(typeof route.query.next === "string" ? route.query.next : undefined));
const description = computed(() =>
  auth.providers.length > 0 ? "使用用户名和密码，或使用第三方账号登录" : "使用用户名和密码登录",
);
const startHref = (provider: AuthProviderInfo) =>
  `/api/auth/oidc/${encodeURIComponent(provider.id)}/start?next=${encodeURIComponent(next.value)}`;

// 后端只返回 { id, label }；href 由前端按当前 next 生成。
const providers = computed<AuthLoginProvider[]>(() =>
  auth.providers.map((provider) => ({ id: provider.id, label: provider.label, href: startHref(provider) })),
);

// Cloudflare 按钮放在 userpass slot；其余 provider 走通用 oidc 区。
const cloudflareProviders = computed(() => providers.value.filter((provider) => provider.id === "cloudflare"));
const otherProviders = computed(() => providers.value.filter((provider) => provider.id !== "cloudflare"));

const QUERY_ERRORS: Record<string, string> = {
  forbidden: "该身份无权登录",
  oidc_failed: "OIDC 登录失败",
};

const MAX_ERROR_DESCRIPTION_LENGTH = 512;

// 只接受 string；去掉控制字符与首尾空白，并按字符数截断。
const sanitizeErrorDescription = (value: unknown): string => {
  if (typeof value !== "string") return "";
  let printable = "";
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code <= 0x1f || code === 0x7f) continue;
    printable += character;
  }
  return [...printable.trim()].slice(0, MAX_ERROR_DESCRIPTION_LENGTH).join("");
};

const queryError = computed(() => {
  const value = route.query.error;
  return typeof value === "string" ? (QUERY_ERRORS[value] ?? null) : null;
});
const queryErrorDescription = computed(() => sanitizeErrorDescription(route.query.error_description));
// 有安全错误码时保留上下文；description 只作为纯文本附加，不渲染 HTML。
const queryErrorMessage = computed(() => {
  const base = queryError.value;
  if (!base) return null;
  const description = queryErrorDescription.value;
  return description ? `OIDC 登录失败：${description}` : base;
});
// userpass 的 submitError 优先，未提交时才显示 query 错误。
const error = computed(() => submitError.value ?? queryErrorMessage.value);

const submit = async ({ username, password }: AuthLoginSubmitPayload) => {
  submitError.value = null;
  loading.value = true;
  try {
    await auth.login(username, password);
    await router.replace(next.value || "/");
  } catch (caught) {
    submitError.value =
      caught instanceof AuthLoginError && caught.status === 401 ? "用户名或密码错误" : "登录失败，请稍后重试";
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  void auth.loadProviders();
});
</script>

<template>
  <div class="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background px-4 py-10">
    <div class="w-full max-w-sm">
      <AuthLogin
        username="root"
        title="登录"
        :description="description"
        :loading="loading"
        :error="error"
        :providers="otherProviders"
        @submit="submit"
      >
        <template v-if="cloudflareProviders.length > 0" #userpass>
          <Button v-for="provider in cloudflareProviders" :key="provider.id" as-child variant="outline" size="lg">
            <a :href="provider.href">使用 {{ provider.label }} 登录</a>
          </Button>
        </template>

        <template #footer>
          <p class="mt-4 text-xs text-muted-foreground">未登录可以浏览内容，创建、修改与删除需要登录。</p>
        </template>
      </AuthLogin>
    </div>
  </div>
</template>
