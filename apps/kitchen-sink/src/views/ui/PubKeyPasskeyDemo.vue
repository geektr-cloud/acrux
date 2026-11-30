<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { v7 as uuidv7 } from "uuid";
import {
  PasskeyRequestError,
  PubKeyClient,
  registerPasskey,
  supportsPasskeys,
  type PasskeyRegistrationResult,
  type ResolvedPubKey,
} from "@acrux/auth";
import { useAuthStore } from "@/stores/auth";
import { CopyBtn, Text } from "@acrux/ui/base";
import { Notice } from "@acrux/ui/display";
import { Button } from "@acrux/ui/ui/button";
import { Card, CardContent } from "@acrux/ui/ui/card";

type KeysState = "loading" | "ready" | "error" | "disabled";

const auth = useAuthStore();

const keys = ref<ResolvedPubKey[]>([]);
const keysState = ref<KeysState>("loading");
const keysMessage = ref("");
const refreshing = ref(false);

const fingerprint = ref("");
const username = ref("");
const usernameMaxLength = 64;

const passkeySupported = ref<boolean | null>(null);
const creating = ref(false);
const createError = ref<string | null>(null);
const credential = ref<PasskeyRegistrationResult | null>(null);

const message = ref("");
const clientKey = ref(0);
const submitting = ref(false);
const submitError = ref<string | null>(null);
const registeredId = ref<string | null>(null);

const selectedKey = computed(() => keys.value.find((key) => key.fingerprint === fingerprint.value) ?? null);
const suggestedUsernames = computed(() => selectedKey.value?.suggested_usernames ?? []);

const isResolvedKey = (value: unknown): value is ResolvedPubKey => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.fingerprint === "string" &&
    candidate.fingerprint.length > 0 &&
    typeof candidate.armoredKey === "string" &&
    Array.isArray(candidate.suggested_usernames) &&
    candidate.suggested_usernames.every((name) => typeof name === "string")
  );
};

const readKeys = (data: unknown): ResolvedPubKey[] => {
  const container = data && typeof data === "object" ? (data as { keys?: unknown }) : undefined;
  const raw = Array.isArray(data) ? data : container?.keys;
  return Array.isArray(raw) ? raw.filter(isResolvedKey) : [];
};

const readStatus = (data: unknown): string | undefined => {
  const container = data && typeof data === "object" ? (data as { status?: unknown }) : undefined;
  return typeof container?.status === "string" ? container.status : undefined;
};

const applyPayload = (data: unknown, emptyMessage: string) => {
  const parsed = readKeys(data);
  if (parsed.length > 0) {
    keys.value = parsed;
    keysState.value = "ready";
    keysMessage.value = "";
    return;
  }

  keys.value = [];
  if (readStatus(data) === "loading") {
    keysState.value = "loading";
    keysMessage.value = "公钥正在解析，可稍等或点击“刷新公钥”。";
    return;
  }
  keysState.value = "error";
  keysMessage.value = emptyMessage;
};

/** 失败时保留已加载的 keys：只有确实没有旧缓存才进入 error 分支。 */
const failKeys = (message: string) => {
  if (keys.value.length > 0) {
    keysState.value = "ready";
    keysMessage.value = "刷新失败，继续使用当前缓存";
    return;
  }
  keysState.value = "error";
  keysMessage.value = message;
};

const loadKeys = async () => {
  if (refreshing.value) return;
  refreshing.value = true;
  try {
    const response = await fetch("/api/auth/pubkey/keys", { headers: { accept: "application/json" } });
    if (response.status === 404) {
      keys.value = [];
      keysState.value = "disabled";
      keysMessage.value = "";
      return;
    }
    if (!response.ok) {
      failKeys(response.status === 503 ? "公钥尚未就绪，可稍后重试或刷新公钥。" : "公钥列表加载失败，请稍后重试。");
      return;
    }
    applyPayload(await response.json().catch(() => undefined), "没有解析到可用公钥，请检查 INITIAL_PUBLIC_KEY。");
  } catch {
    failKeys("网络错误：无法连接公钥端点。");
  } finally {
    refreshing.value = false;
  }
};

const refreshKeys = async () => {
  if (refreshing.value) return;
  refreshing.value = true;
  try {
    const response = await fetch("/api/auth/pubkey/refresh", { method: "POST", credentials: "same-origin" });
    if (response.status === 404) {
      keys.value = [];
      keysState.value = "disabled";
      keysMessage.value = "";
      return;
    }
    if (!response.ok) {
      failKeys(
        response.status === 403
          ? "请求来源校验失败，请确认访问地址与 PUBLIC_ORIGIN 一致。"
          : "刷新公钥失败，旧缓存可能仍可用，请稍后重试。",
      );
      return;
    }
    applyPayload(await response.json().catch(() => undefined), "刷新后仍没有可用公钥，请检查 INITIAL_PUBLIC_KEY。");
  } catch {
    failKeys("网络错误：无法连接公钥端点。");
  } finally {
    refreshing.value = false;
  }
};

const onSelect = (key: ResolvedPubKey | null) => {
  const suggestion = key?.suggested_usernames[0];
  // 只预填建议，不覆盖用户已经输入的名字。
  if (suggestion && username.value.trim().length === 0) username.value = suggestion;
};

const passkeyErrorText = (caught: unknown): string => {
  if (caught instanceof DOMException) {
    if (caught.name === "NotAllowedError" || caught.name === "AbortError") return "Passkey 创建已取消或未完成";
    if (caught.name === "SecurityError") return "Passkey 需要 localhost 或 HTTPS，并检查 RP 配置";
  }
  if (caught instanceof PasskeyRequestError) {
    if (caught.status === 401) return "匿名 attestation 未启用或挑战已过期，请刷新公钥后重试";
    if (caught.status === 403) return "请求来源校验失败，请确认访问地址与 PUBLIC_ORIGIN 一致";
    if (caught.status === 503) return "公钥尚未就绪，无法创建 Passkey";
  }
  return "Passkey 创建失败，请稍后重试";
};

const createPasskey = async () => {
  if (creating.value || submitting.value) return;

  const name = username.value.trim();
  if (!name) {
    createError.value = "请先填写用户名";
    return;
  }
  if (/[\r\n]/.test(name) || name.length > usernameMaxLength) {
    createError.value = `用户名不能包含换行，且不超过 ${usernameMaxLength} 个字符`;
    return;
  }
  if (passkeySupported.value === false) {
    createError.value = "当前浏览器或访问环境不支持 WebAuthn";
    return;
  }

  creating.value = true;
  createError.value = null;
  registeredId.value = null;
  try {
    // 点击时再确认一次能力，避免页面打开后环境变化（例如非 secure context）。
    if (!(await supportsPasskeys())) {
      passkeySupported.value = false;
      createError.value = "当前浏览器或访问环境不支持 WebAuthn";
      return;
    }
    // 匿名 attestation：服务端只返回 { id, public_key }，不写 session、不加入凭据集合。
    const registered = await registerPasskey();
    credential.value = registered;
    // Message Timestamp 就是这里的 UUIDv7 生成时间；服务端据此判断 5 分钟有效窗口。
    message.value = `${uuidv7()}:${name}:${registered.id}:${registered.public_key}`;
    username.value = name;
    // 换一把 Passkey 时重挂组件，清掉上一把的内部签名输入。
    clientKey.value += 1;
    submitError.value = null;
  } catch (caught) {
    createError.value = passkeyErrorText(caught);
  } finally {
    creating.value = false;
  }
};

const submitErrorText = (status: number): string => {
  if (status === 401) return "OpenPGP 签名验证失败：请确认签名内容、所选公钥与 armored 签名一致。";
  if (status === 403) return "请求来源校验失败，请确认访问地址与 PUBLIC_ORIGIN 一致。";
  if (status === 409) return "该 Passkey 凭据已存在且公钥不一致，请重新创建 Passkey。";
  if (status === 410) return "签名消息已过期，请重新创建 Passkey 生成新消息。";
  if (status === 413) return "请求内容过大，请重新创建 Passkey 后再试。";
  if (status === 400) return "请求内容或签名格式无效，请重新创建 Passkey 后再试。";
  if (status === 503) return "公钥尚未就绪，请先刷新公钥再试。";
  if (status === 415) return "请求格式不被支持，请刷新页面重试。";
  return "注册失败，请稍后重试。";
};

const onSubmit = async (payload: { fingerprint: string; signature: string }) => {
  if (submitting.value || creating.value) return;
  if (!credential.value || message.value.length === 0) {
    submitError.value = "请先创建 Passkey，生成待签名消息。";
    return;
  }

  const current = credential.value;
  submitting.value = true;
  submitError.value = null;
  try {
    const response = await fetch("/api/auth/pubkey/register", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fingerprint: payload.fingerprint,
        message: message.value,
        signature: payload.signature,
        credential: { id: current.id, public_key: current.public_key },
      }),
    });
    if (!response.ok) {
      submitError.value = submitErrorText(response.status);
      return;
    }

    const data = (await response.json().catch(() => undefined)) as { id?: unknown } | undefined;
    registeredId.value = typeof data?.id === "string" && data.id ? data.id : current.id;
    // 动态凭据已加入当前 isolate 的登录凭据集合，刷新登录页按钮状态。
    await auth.loadPasskeyStatus();
  } catch {
    submitError.value = "网络错误：注册请求未完成，请确认连接后重试。";
  } finally {
    submitting.value = false;
  }
};

const reset = () => {
  credential.value = null;
  message.value = "";
  registeredId.value = null;
  submitError.value = null;
  createError.value = null;
  clientKey.value += 1;
};

onMounted(async () => {
  passkeySupported.value = await supportsPasskeys();
  await loadKeys();
});
</script>

<template>
  <Card>
    <CardContent class="flex flex-col gap-3">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="flex flex-col gap-1">
          <Text variant="h2" class="text-sm font-medium">PGP 授权 Passkey · 匿名注册</Text>
          <Text variant="muted" class="text-muted-foreground text-xs">
            信任起点来自部署变量 <Text variant="inlineCode" class="font-mono">INITIAL_PUBLIC_KEY</Text>；用本地 PGP
            私钥签名证明控制权后，新 Passkey 只加入当前 Worker 内存，不落库、不绑定账户。
          </Text>
        </div>
        <Button
          v-if="keysState !== 'disabled'"
          type="button"
          variant="secondary"
          size="sm"
          :disabled="refreshing"
          @click="refreshKeys"
        >
          {{ refreshing ? "刷新中…" : "刷新公钥" }}
        </Button>
      </div>

      <Text v-if="keysState === 'loading'" variant="muted" class="text-muted-foreground text-xs" role="status"
        >正在加载公钥…</Text
      >

      <Notice v-else-if="keysState === 'disabled'" tone="info" title="PGP 授权注册已关闭">
        当前部署未配置 <Text variant="inlineCode" class="font-mono">INITIAL_PUBLIC_KEY</Text>。在
        <Text variant="inlineCode" class="font-mono">.dev.vars</Text> 或 Worker vars 中设置公钥来源（如
        <Text variant="inlineCode" class="font-mono">github:username</Text>）并重启 Worker
        后，此区才会加载公钥。旧的“Passkey · 手动注册”流程不受影响。
      </Notice>

      <Notice v-else-if="keysState === 'error'" tone="error" title="公钥加载失败">
        {{ keysMessage }}
        <template #actions>
          <Button type="button" variant="secondary" size="sm" :disabled="refreshing" @click="loadKeys">
            重新加载
          </Button>
          <Button type="button" variant="secondary" size="sm" :disabled="refreshing" @click="refreshKeys">
            刷新公钥
          </Button>
        </template>
      </Notice>

      <template v-else>
        <Text variant="muted" class="text-muted-foreground text-xs">
          已加载 {{ keys.length }} 把公钥。选择公钥后会自动填入建议用户名，但可改成任意名字；名字只存在于签名消息里。
        </Text>

        <Text
          v-if="keysMessage"
          variant="body"
          role="status"
          class="border border-border bg-muted/20 px-2 py-1 text-xs text-destructive"
        >
          {{ keysMessage }}
        </Text>

        <PubKeyClient
          :key="clientKey"
          v-model:fingerprint="fingerprint"
          variant="modal"
          :message="message"
          :public-keys="keys"
          :loading="submitting"
          :disabled="!credential || creating"
          submit-label="使用 Passkey 注册"
          @select="onSelect"
          @submit="onSubmit"
        >
          <template #guide>
            <Text variant="muted" class="text-sm text-muted-foreground">
              先在下方创建 Passkey，得到待签名消息；再在本地终端执行下方命令生成 detached armor
              签名，把签名粘贴回签名框提交。私钥不会离开本机。
            </Text>
          </template>

          <template #default>
            <div class="grid gap-2 border border-border bg-muted/20 p-3">
              <label for="pubkey-passkey-username" class="text-sm font-medium leading-none">用户名</label>
              <input
                id="pubkey-passkey-username"
                v-model="username"
                type="text"
                name="pubkey-passkey-username"
                :maxlength="usernameMaxLength"
                list="pubkey-passkey-usernames"
                autocomplete="off"
                spellcheck="false"
                required
                placeholder="例如 GitHub / GitLab 账号名"
                class="h-9 w-full border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="creating || submitting || Boolean(credential)"
              />
              <datalist id="pubkey-passkey-usernames">
                <option v-for="name in suggestedUsernames" :key="name" :value="name" />
              </datalist>

              <div v-if="suggestedUsernames.length > 0" class="flex flex-wrap items-center gap-1">
                <span class="text-muted-foreground text-xs">建议：</span>
                <button
                  v-for="name in suggestedUsernames"
                  :key="name"
                  type="button"
                  class="border border-border bg-background px-1.5 py-0.5 font-mono text-xs hover:bg-muted"
                  :disabled="creating || submitting || Boolean(credential)"
                  @click="username = name"
                >
                  {{ name }}
                </button>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  :disabled="creating || submitting || passkeySupported === false"
                  @click="createPasskey"
                >
                  {{ creating ? "等待 Passkey 对话框…" : credential ? "重新创建 Passkey" : "创建 Passkey" }}
                </Button>
                <Button
                  v-if="credential"
                  type="button"
                  variant="secondary"
                  size="sm"
                  :disabled="creating || submitting"
                  @click="reset"
                >
                  重置消息
                </Button>
                <span class="text-muted-foreground text-xs">
                  {{
                    passkeySupported === false
                      ? "当前环境不支持 WebAuthn，需要 localhost 或 HTTPS。"
                      : credential
                        ? "消息已生成，用户名与建议已锁定；修改前先点“重置消息”。"
                        : "匿名创建 Passkey，不写 session、不自动登录。"
                  }}
                </span>
              </div>

              <Text v-if="createError" variant="body" role="alert" class="text-destructive text-xs">{{
                createError
              }}</Text>
            </div>
          </template>

          <template #button="{ loading }">{{ loading ? "注册中…" : "使用 Passkey 注册" }}</template>
        </PubKeyClient>

        <Text
          v-if="submitError"
          variant="body"
          role="alert"
          class="border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {{ submitError }}
        </Text>

        <div v-if="registeredId" class="flex flex-col gap-2 border border-border p-3">
          <Text variant="h3" class="text-xs font-medium">已加入当前 Worker 内存</Text>
          <div class="flex items-start gap-2">
            <Text variant="inlineCode" class="min-w-0 flex-1 break-all text-xs">{{ registeredId }}</Text>
            <CopyBtn :value="registeredId" label="复制 credential id" />
          </div>
          <Text variant="muted" class="text-muted-foreground text-xs">
            已刷新登录页 Passkey 状态，可直接去登录页测试。凭据仅存在于当前 isolate；Worker 重启、部署更新或 isolate
            漂移后失效，需要重新走本流程。
          </Text>
          <div>
            <Button type="button" variant="secondary" size="sm" @click="reset">继续注册另一把</Button>
          </div>
        </div>
      </template>
    </CardContent>
  </Card>
</template>
