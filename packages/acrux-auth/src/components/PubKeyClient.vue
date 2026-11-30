<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from "vue";
import { Text } from "@acrux/ui/base";
import { CodeBlock, Disclosure, Notice } from "@acrux/ui/display";
import { Select } from "@acrux/ui/fields";
import { Button } from "@acrux/ui/ui/button";
import { Textarea } from "@acrux/ui/ui/textarea";
import {
  createPowerShellSignCommand,
  createPubKeySignCommand,
  detectPreferredShell,
  normalizeFingerprint,
  type PubKeyClientEmits,
  type PubKeyClientProps,
  type PubKeyClientSlots,
  type PubKeyClientSubmitPayload,
  type PubKeyShell,
} from "../pubkey-client";

const props = withDefaults(defineProps<PubKeyClientProps>(), {
  fingerprint: "",
  loading: false,
  disabled: false,
  name: "pubkey",
  submitLabel: "验证签名",
  loadingLabel: "验证中…",
  variant: "modal",
  vulgar: false,
});

const emit = defineEmits<PubKeyClientEmits>();
defineSlots<PubKeyClientSlots>();

const fingerprint = defineModel<string>("fingerprint", { default: "" });
const signature = ref("");

const uid = useId();
const selectId = computed(() => `${props.name}-${uid}-key`);
const signatureId = computed(() => `${props.name}-${uid}-signature`);
const errorId = computed(() => `${props.name}-${uid}-error`);
const selectionErrorId = computed(() => `${props.name}-${uid}-key-error`);
const signatureHintId = computed(() => `${props.name}-${uid}-signature-hint`);

const stepHeadingId = (step: "content" | "command" | "signature") => `${props.name}-${uid}-${step}-heading`;
const tabId = (shell: PubKeyShell) => `${props.name}-${uid}-${shell}-tab`;

const isBusy = computed(() => props.loading || props.disabled);

/**
 * 匹配前去掉空白并转大写；空值回落到第一把公钥。
 * 非空但不匹配时保持 `null`，不回退，交给调用方纠正选择。
 */
const selectedKey = computed(() => {
  const wanted = normalizeFingerprint(fingerprint.value);
  if (!wanted) return props.publicKeys[0] ?? null;
  return props.publicKeys.find((key) => normalizeFingerprint(key.fingerprint) === wanted) ?? null;
});
const selectedFingerprint = computed(() => selectedKey.value?.fingerprint ?? "");

const shellOrder: PubKeyShell[] = ["unix", "powershell"];
// 先以 SSR 稳定的 unix 渲染，挂载后再按真实 userAgent 切到 Windows 的默认 tab。
const activeShell = ref<PubKeyShell>("unix");
const tabRefs = ref<HTMLButtonElement[]>([]);

const shellTabs = computed(() =>
  shellOrder.map((shell) => ({
    shell,
    label:
      shell === "unix"
        ? props.vulgar
          ? "Normal Shell"
          : "Unix-like Shell"
        : props.vulgar
          ? "Fucking PowerShell"
          : "PowerShell",
  })),
);

const setTabRef = (index: number, element: unknown) => {
  if (element instanceof HTMLButtonElement) tabRefs.value[index] = element;
};

const selectShell = (shell: PubKeyShell) => {
  activeShell.value = shell;
};

const onTabKeydown = (event: KeyboardEvent, index: number) => {
  let next = index;
  if (event.key === "ArrowRight") next = (index + 1) % shellOrder.length;
  else if (event.key === "ArrowLeft") next = (index - 1 + shellOrder.length) % shellOrder.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = shellOrder.length - 1;
  else return;

  event.preventDefault();
  const shell = shellOrder[next];
  if (!shell) return;
  // selection follows focus：方向键移动焦点时同步切换面板。
  selectShell(shell);
  void nextTick(() => tabRefs.value[next]?.focus());
};

const isPage = computed(() => props.variant === "page");
const rootClass = computed(() => (isPage.value ? "min-h-svh w-full bg-background text-foreground" : "w-full"));
const cardClass = computed(() =>
  isPage.value
    ? "mx-auto w-full max-w-7xl px-6 py-10 text-foreground sm:px-10 lg:px-14"
    : "flex max-h-[85vh] w-full flex-col overflow-hidden border border-border bg-card text-card-foreground shadow-sm",
);
const bodyClass = computed(() => (isPage.value ? "" : "min-h-0 flex-1 overflow-y-auto p-5"));
const formClass = "mt-6 grid gap-6";
const sectionClass = "grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)] lg:gap-x-8";
const messageMaxHeight = computed(() => (isPage.value ? "16rem" : "10rem"));
const actionsClass = "flex justify-start pt-1";

const command = computed(() => {
  if (!selectedKey.value || props.message.length === 0) return null;
  return activeShell.value === "powershell"
    ? createPowerShellSignCommand({ message: props.message, fingerprint: selectedKey.value.fingerprint })
    : createPubKeySignCommand({ message: props.message, fingerprint: selectedKey.value.fingerprint });
});

// 只在命中的情况下把模型收敛到公钥自身的 canonical fingerprint；未命中不动模型。
watch(
  selectedKey,
  (key) => {
    if (key && fingerprint.value !== key.fingerprint) fingerprint.value = key.fingerprint;
  },
  { immediate: true },
);

watch(selectedKey, (key) => emit("select", key));

const submitError = ref("");
const fingerprintSelection = computed<string | null>({
  get: () => selectedFingerprint.value,
  set: (value) => {
    fingerprint.value = value ?? "";
    submitError.value = "";
  },
});
const selectionError = computed(() => {
  if (selectedKey.value || props.publicKeys.length === 0) return "";
  return `所选公钥 ${normalizeFingerprint(fingerprint.value)} 不在可用列表中，请重新选择。`;
});
const errorContainer = ref<HTMLElement | null>(null);

const showError = async (message: string) => {
  submitError.value = message;
  await nextTick();
  errorContainer.value?.focus();
};

let submitLock = false;

const handleSubmit = () => {
  if (submitLock || isBusy.value) return;
  if (!selectedKey.value) {
    void showError(selectionError.value || "请选择用于验证签名的公钥");
    return;
  }
  if (!command.value) {
    void showError("请填写要签名的内容");
    return;
  }
  if (signature.value.trim().length === 0) {
    void showError("请粘贴 armored 签名");
    return;
  }

  submitLock = true;
  const payload: PubKeyClientSubmitPayload = {
    fingerprint: selectedKey.value.fingerprint,
    signature: signature.value,
  };
  emit("submit", payload);
  // 父组件通常立刻把 loading 设为 true；这个锁只挡住同一事件循环内的重复提交。
  setTimeout(() => {
    submitLock = false;
  }, 0);
};

onMounted(() => {
  activeShell.value = detectPreferredShell(typeof navigator === "undefined" ? undefined : navigator.userAgent);
  emit("select", selectedKey.value);
});

watch(isBusy, (busy) => {
  if (!busy) submitError.value = "";
});
</script>

<template>
  <div data-slot="pubkey-client" :data-variant="variant" :class="rootClass">
    <section data-slot="card" :class="cardClass">
      <div data-slot="body" :class="bodyClass">
        <div v-if="isPage" data-slot="page-header">
          <slot name="guide" :command="command" />
        </div>
        <slot v-else name="guide" :command="command">
          <Text variant="lead" class="text-sm text-muted-foreground">
            在本地终端执行下方命令，用所选 OpenPGP 公钥对应的私钥对内容做 detached armor 签名，再把签名粘贴回来。
          </Text>
        </slot>

        <form data-slot="form" :class="formClass" :aria-busy="isBusy || undefined" @submit.prevent="handleSubmit">
          <section data-slot="step-content" :class="sectionClass" :aria-labelledby="stepHeadingId('content')">
            <div class="grid min-w-0 content-start gap-4">
              <div class="flex items-center gap-1.5">
                <Text :id="stepHeadingId('content')" variant="h2" class="text-base font-medium"> 选择您的公钥 </Text>
              </div>

              <div v-if="publicKeys.length > 0" data-slot="key-select">
                <Select
                  :id="selectId"
                  v-model="fingerprintSelection"
                  :items="publicKeys"
                  :transform-fn="(key) => ({ value: key.fingerprint, label: key.fingerprint })"
                  placeholder="请选择公钥"
                  :disabled="isBusy"
                  :aria-labelledby="stepHeadingId('content')"
                  :aria-invalid="selectionError ? 'true' : undefined"
                  :aria-describedby="selectionError ? selectionErrorId : undefined"
                  class="[&_[data-slot=select-trigger]]:h-9"
                />
                <input type="hidden" :name="`${name}-fingerprint`" :value="selectedFingerprint" :disabled="isBusy" />
              </div>

              <Notice
                v-else-if="publicKeys.length === 0"
                data-slot="key-empty"
                class="border border-border bg-muted/20 p-3 text-sm text-muted-foreground"
              >
                没有可用公钥，无法生成签名命令。
              </Notice>

              <Notice
                v-if="selectionError"
                :id="selectionErrorId"
                data-slot="key-invalid"
                tone="error"
                role="alert"
                class="border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {{ selectionError }}
              </Notice>

              <slot
                name="default"
                :public-key="selectedKey"
                :fingerprint="selectedFingerprint"
                :command="command"
                :disabled="isBusy"
                :loading="loading"
              />
            </div>

            <aside aria-label="公钥辅助信息" class="grid min-w-0 content-start gap-4 lg:border-l lg:pl-6">
              <div v-if="selectedKey" data-slot="key" class="grid gap-2">
                <slot name="key" :public-key="selectedKey" :fingerprint="selectedKey.fingerprint">
                  <dl class="grid gap-2 text-xs">
                    <div data-slot="key-fingerprint">
                      <Text as="dt" variant="muted" class="font-medium text-muted-foreground">Primary fingerprint</Text>
                      <Text as="dd" class="mt-0.5">
                        <Text variant="inlineCode" class="break-all font-mono">{{ selectedKey.fingerprint }}</Text>
                      </Text>
                    </div>
                  </dl>
                  <Disclosure data-slot="key-armored" summary="查看 Armored 公钥" class="border border-border">
                    <CodeBlock
                      :value="selectedKey.armoredKey"
                      copy-label="复制 Armored public key"
                      max-height="12rem"
                    />
                  </Disclosure>
                </slot>
              </div>
              <slot name="page-aside" />
            </aside>
          </section>

          <section data-slot="step-command" :class="sectionClass" :aria-labelledby="stepHeadingId('command')">
            <div class="grid min-w-0 content-start gap-4">
              <div class="flex items-center gap-1.5">
                <Text :id="stepHeadingId('command')" variant="h2" class="text-base font-medium">
                  在本地生成对以下内容的签名
                </Text>
              </div>

              <div data-slot="message">
                <div data-slot="message-text">
                  <CodeBlock
                    :value="message || '（空）'"
                    :copy="Boolean(message)"
                    copy-label="复制 签名内容"
                    :max-height="messageMaxHeight"
                  />
                </div>
                <Text v-if="message.length === 0" variant="muted" class="mt-1.5 text-xs text-muted-foreground">
                  内容为空，无法生成签名命令。
                </Text>
              </div>
            </div>

            <aside aria-label="签名命令与辅助信息" class="grid min-w-0 content-start gap-4 lg:border-l lg:pl-6">
              <div data-slot="command">
                <Text as="p" variant="small" class="text-sm font-medium leading-none">签名命令</Text>
                <div
                  data-slot="command-tabs"
                  role="tablist"
                  aria-label="签名命令 Shell"
                  class="mt-2 grid grid-cols-2 border-b border-border"
                >
                  <button
                    v-for="(tab, index) in shellTabs"
                    :id="tabId(tab.shell)"
                    :key="tab.shell"
                    :ref="(element) => setTabRef(index, element)"
                    type="button"
                    role="tab"
                    :aria-selected="activeShell === tab.shell"
                    :tabindex="activeShell === tab.shell ? 0 : -1"
                    class="-mb-px inline-flex h-8 w-full items-center justify-center border-b-2 px-3 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50"
                    :class="
                      activeShell === tab.shell
                        ? 'border-foreground text-foreground'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    "
                    @click="selectShell(tab.shell)"
                    @keydown="onTabKeydown($event, index)"
                  >
                    {{ tab.label }}
                  </button>
                </div>

                <div
                  data-slot="command-panel"
                  role="tabpanel"
                  :aria-labelledby="tabId(activeShell)"
                  tabindex="0"
                  class="mt-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <slot name="command" :command="command">
                    <div v-if="command" data-slot="command-text">
                      <CodeBlock
                        :value="command"
                        copy-label="复制 签名命令"
                        max-height="none"
                        class="overflow-x-auto"
                      />
                    </div>
                    <Text v-else variant="muted" class="text-xs text-muted-foreground">
                      填写签名内容并选择有效公钥后生成命令。
                    </Text>
                  </slot>
                </div>
              </div>
              <div class="grid gap-2">
                <Text variant="h3" class="text-sm font-medium">命令安全</Text>
                <Text variant="muted" class="text-sm text-muted-foreground">
                  页面不会执行命令；请复制后在受信任的本地终端运行，生成 detached armor 签名。
                </Text>
              </div>
            </aside>
          </section>

          <section data-slot="step-signature" :class="sectionClass" :aria-labelledby="stepHeadingId('signature')">
            <div class="grid min-w-0 content-start gap-4">
              <div class="flex items-center gap-1.5">
                <Text :id="stepHeadingId('signature')" variant="h2" class="text-base font-medium">签名内容</Text>
              </div>

              <div data-slot="signature">
                <Textarea
                  :id="signatureId"
                  v-model="signature"
                  :name="`${name}-signature`"
                  :disabled="isBusy"
                  :aria-labelledby="stepHeadingId('signature')"
                  :aria-describedby="submitError ? `${signatureHintId} ${errorId}` : signatureHintId"
                  :aria-invalid="submitError ? 'true' : undefined"
                  :rows="isPage ? 5 : 6"
                  required
                  spellcheck="false"
                  autocomplete="off"
                  class="block field-sizing-auto w-full border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>

              <div
                :id="errorId"
                ref="errorContainer"
                data-slot="error"
                :class="submitError ? 'mt-1' : undefined"
                role="alert"
                aria-live="polite"
                tabindex="-1"
              >
                <slot v-if="submitError" name="error" :message="submitError">
                  <Notice
                    tone="error"
                    role="status"
                    aria-live="off"
                    class="border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {{ submitError }}
                  </Notice>
                </slot>
              </div>

              <div data-slot="actions" :class="actionsClass">
                <slot name="actions" :disabled="isBusy || !command" :loading="loading">
                  <Button
                    data-slot="submit"
                    type="submit"
                    :disabled="isBusy || !command"
                    class="inline-flex h-9 min-w-32 items-center justify-center border border-primary bg-primary px-3 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <slot name="button" :disabled="isBusy || !command" :loading="loading">
                      {{ loading ? loadingLabel : submitLabel }}
                    </slot>
                  </Button>
                </slot>
              </div>
            </div>

            <aside aria-label="签名辅助信息" class="grid min-w-0 content-start gap-2 lg:border-l lg:pl-6">
              <Text variant="h3" class="text-sm font-medium">签名格式</Text>
              <Text :id="signatureHintId" variant="muted" class="text-sm text-muted-foreground">
                粘贴 <Text variant="inlineCode" class="break-all font-mono">-----BEGIN PGP SIGNATURE-----</Text>
                开头的完整文本。
              </Text>
            </aside>
          </section>
        </form>
      </div>
    </section>
  </div>
</template>
