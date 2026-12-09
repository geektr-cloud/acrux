<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { PasskeyRequestError, sanitizeNext, supportsPasskeys } from "@geektr.cloud/acrux-auth";
import { useAuthStore, AuthLoginError, type AuthProviderInfo } from "@/stores/auth";
import { AuthLogin, type AuthLoginProvider, type AuthLoginSubmitPayload } from "@geektr.cloud/acrux-ui/auth";
import { Text } from "@geektr.cloud/acrux-ui/base";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const loading = ref(false);
const submitError = ref<string | null>(null);
const passkeySupported = ref(false);
const passkeyLoading = ref(false);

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

// 已启用且有 WebAuthn 能力时才显示入口；服务端仍会自行校验 session / origin。
const passkeyVisible = computed(() => auth.passkeyEnabled && passkeySupported.value);

// 只映射安全文案，不透传内部错误或服务端响应体。
const passkeyErrorText = (caught: unknown): string => {
  if (caught instanceof DOMException) {
    if (caught.name === "NotAllowedError" || caught.name === "AbortError") return "Passkey 登录已取消或未完成";
    if (caught.name === "SecurityError") return "Passkey 需要 localhost 或 HTTPS，并检查 RP 配置";
  }
  if (caught instanceof PasskeyRequestError) {
    if (caught.status === 404) return "Passkey 凭据未配置或已失效";
    if (caught.status === 503) return "Passkey 登录暂不可用";
    if (caught.status === 403) return "请求来源校验失败，请确认访问地址与 PUBLIC_ORIGIN 一致";
    if (caught.status === 401) return "Passkey 校验未通过，请重试或使用其他方式登录";
  }
  return "Passkey 登录失败，请稍后重试";
};

const loginWithPasskey = async () => {
  if (passkeyLoading.value || loading.value) return;
  submitError.value = null;
  passkeyLoading.value = true;
  try {
    await auth.loginWithPasskey();
    await router.replace(next.value || "/");
  } catch (caught) {
    submitError.value = passkeyErrorText(caught);
  } finally {
    passkeyLoading.value = false;
  }
};

onMounted(() => {
  void auth.loadProviders();
  void auth.loadPasskeyStatus();
  void supportsPasskeys().then((supported) => {
    passkeySupported.value = supported;
  });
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
        :disabled="passkeyLoading"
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
          <Text variant="muted" class="mt-4 text-xs text-muted-foreground"
            >未登录可以浏览内容，创建、修改与删除需要登录。</Text
          >
        </template>

        <template v-if="passkeyVisible" #after-form>
          <Button
            type="button"
            variant="outline"
            size="lg"
            class="mt-3 w-full"
            :disabled="passkeyLoading || loading"
            @click="loginWithPasskey"
          >
            {{ passkeyLoading ? "正在验证 Passkey…" : "使用 Passkey 登录" }}
          </Button>
        </template>
      </AuthLogin>
    </div>
  </div>
</template>
