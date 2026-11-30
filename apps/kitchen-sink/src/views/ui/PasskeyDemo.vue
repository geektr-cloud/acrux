<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import { PasskeyRequestError, registerPasskey, supportsPasskeys, type PasskeyRegistrationResult } from "@acrux/auth";
import { useAuthStore } from "@/stores/auth";
import { CopyBtn, Text } from "@acrux/ui/base";
import { Button } from "@acrux/ui/ui/button";
import { Card, CardContent } from "@acrux/ui/ui/card";

const auth = useAuthStore();

const supported = ref<boolean | null>(null);
const registering = ref(false);
const error = ref<string | null>(null);
const result = ref<PasskeyRegistrationResult | null>(null);

const credentialLine = computed(() => (result.value ? `PASSKEY_CREDENTIAL_ID=${result.value.id}` : ""));
const publicKeyLine = computed(() => (result.value ? `PASSKEY_PUBLIC_KEY=${result.value.public_key}` : ""));

const loginHref = computed(() => ({ name: "login", query: { next: "/ui" } }));

// 只映射安全文案；不透传内部错误或服务端响应体。
const registerErrorText = (caught: unknown): string => {
  if (caught instanceof DOMException) {
    if (caught.name === "NotAllowedError" || caught.name === "AbortError") return "Passkey 注册已取消或未完成";
    if (caught.name === "SecurityError") return "Passkey 需要 localhost 或 HTTPS，并检查 RP 配置";
  }
  if (caught instanceof PasskeyRequestError) {
    if (caught.status === 401) return "登录已失效，请重新登录后再注册";
    if (caught.status === 403) return "请求来源校验失败，请确认访问地址与 PUBLIC_ORIGIN 一致";
  }
  return "Passkey 注册失败，请稍后重试";
};

const register = async () => {
  if (!auth.authenticated || registering.value) return;
  error.value = null;
  registering.value = true;
  try {
    result.value = await registerPasskey();
  } catch (caught) {
    error.value = registerErrorText(caught);
  } finally {
    registering.value = false;
  }
};

onMounted(async () => {
  supported.value = await supportsPasskeys();
});
</script>

<template>
  <Card>
    <CardContent class="flex flex-col gap-3">
      <Text variant="h2" class="text-sm font-medium">Passkey · 手动注册</Text>
      <Text variant="muted" class="text-muted-foreground text-xs">
        先用用户名密码或 Cloudflare 登录，再在这里注册。注册结果需手动写入
        <Text variant="inlineCode">.dev.vars</Text> / Worker vars 并重启才生效；整个过程只保留一把凭据。
      </Text>

      <Text v-if="supported === null" variant="muted" class="text-muted-foreground text-xs">正在检测浏览器能力…</Text>

      <Text v-else-if="!supported" variant="muted" role="status" class="text-muted-foreground text-xs">
        当前浏览器或访问环境不支持 WebAuthn。需要 localhost 或 HTTPS，且浏览器支持 Passkey。
      </Text>

      <template v-else>
        <Text v-if="!auth.authenticated" variant="muted" role="status" class="text-muted-foreground text-xs">
          需要先登录后才能注册。
          <RouterLink :to="loginHref" class="underline">去登录</RouterLink>
        </Text>

        <template v-else>
          <div class="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" size="sm" :disabled="registering" @click="register">
              {{ registering ? "正在注册…" : "注册 Passkey" }}
            </Button>
            <span class="text-muted-foreground text-xs">会调起系统 Passkey 对话框</span>
          </div>

          <Text v-if="error" variant="body" role="alert" class="text-destructive text-xs">{{ error }}</Text>

          <div v-if="result" class="flex flex-col gap-2 border border-border p-3">
            <Text variant="h3" class="text-xs font-medium">写入环境变量后重启</Text>
            <div class="flex items-start gap-2">
              <Text variant="inlineCode" class="min-w-0 flex-1 break-all text-xs">{{ credentialLine }}</Text>
              <CopyBtn :value="result.id" label="复制 PASSKEY_CREDENTIAL_ID" />
            </div>
            <div class="flex items-start gap-2">
              <Text variant="inlineCode" class="min-w-0 flex-1 break-all text-xs">{{ publicKeyLine }}</Text>
              <CopyBtn :value="result.public_key" label="复制 PASSKEY_PUBLIC_KEY" />
            </div>
            <Text variant="muted" class="text-muted-foreground text-xs">
              写入 .dev.vars / Worker vars 后重启才启用；公钥不是私钥；本次仅验证一把。撤销时清空这两个值并重启。
            </Text>
          </div>
        </template>
      </template>
    </CardContent>
  </Card>
</template>
