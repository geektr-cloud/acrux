<script setup lang="ts">
import { ref } from "vue";
import { PubKeyClient } from "@geektr.cloud/acrux-ui/auth";
import type { PubKeyClientProps, PubKeyClientSubmitPayload } from "@geektr.cloud/acrux-ui/auth";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();

const publicKeys: PubKeyClientProps["publicKeys"] = [
  {
    fingerprint: "0123456789ABCDEF0123456789ABCDEF01234567",
    armoredKey: `-----BEGIN PGP PUBLIC KEY BLOCK-----

Zml4dHVyZS1wdWJsaWMta2V5LW5vdC1mb3ItY29tbWFuZHM=
-----END PGP PUBLIC KEY BLOCK-----`,
    suggested_usernames: ["docs-user"],
  },
];
const message = "Acrux docs fixture\n仅用于本地签名流程展示";
const shellMessage = "it's $HOME\\fixture";
const fixtureSignature = `-----BEGIN PGP SIGNATURE-----
Zml4dHVyZS1zaWduYXR1cmUtbm90LXZlcmlmaWVk
-----END PGP SIGNATURE-----`;

const emptyFingerprint = ref("");
const workflowFingerprint = ref("");
const workflowSubmit = ref("");
const shellFingerprint = ref("");
const resetFingerprint = ref("");
const resetMessage = ref(message);
const pageFingerprint = ref("");
const modalFingerprint = ref("");
const loadingFingerprint = ref("");
const disabledFingerprint = ref("");

const recordSubmit = (payload: PubKeyClientSubmitPayload) => {
  workflowSubmit.value = JSON.stringify(payload);
};
const replaceMessage = () => {
  resetMessage.value = `${message}\nreplacement: 旧签名必须作废`;
};
</script>

<template>
  <PubKeyClient v-if="props.scenario === 'empty'" v-model:fingerprint="emptyFingerprint" message="" :public-keys="[]" />

  <div v-else-if="props.scenario === 'workflow'" class="grid gap-3">
    <PubKeyClient
      v-model:fingerprint="workflowFingerprint"
      :message="message"
      :public-keys="publicKeys"
      content-summary="docs-user · 固定 Passkey fixture"
      submit-label="提交固定签名"
      @submit="recordSubmit"
    >
      <template #guide>
        <p class="text-sm text-muted-foreground">
          guide slot：可返回准备阶段，再逐步前进。示例签名文本为 {{ fixtureSignature.length }} 字符。
        </p>
      </template>
      <template #default="{ fingerprint, disabled }">
        <p class="text-xs break-all text-muted-foreground">
          default slot：fingerprint={{ fingerprint || "未选择" }}；disabled={{ disabled }}。
        </p>
      </template>
      <template #page-aside>
        <p class="text-xs text-muted-foreground">page-aside slot：不会执行 gpg、OpenPGP、fetch 或真实认证。</p>
      </template>
    </PubKeyClient>
    <output class="text-xs break-all text-muted-foreground">
      {{ workflowSubmit || "在 submit 阶段粘贴任意非空 armored fixture，提交后在此显示 payload。" }}
    </output>
  </div>

  <div v-else-if="props.scenario === 'shell'" class="grid gap-3">
    <PubKeyClient
      v-model:fingerprint="shellFingerprint"
      :message="shellMessage"
      :public-keys="publicKeys"
      name="shell-fixture"
    />
    <p class="text-xs text-muted-foreground">只渲染命令文本；复制和终端执行由你显式决定。</p>
  </div>

  <div v-else-if="props.scenario === 'reset'" class="grid justify-start gap-3">
    <PubKeyClient
      v-model:fingerprint="resetFingerprint"
      :message="resetMessage"
      :public-keys="publicKeys"
      name="reset-fixture"
    />
    <Button type="button" variant="outline" size="sm" @click="replaceMessage">更换 message 并作废旧签名</Button>
    <output class="max-w-full text-xs break-all text-muted-foreground">当前 message：{{ resetMessage }}</output>
  </div>

  <div v-else-if="props.scenario === 'variants'" class="grid gap-5">
    <section class="grid gap-2" aria-labelledby="pubkey-page-fixture">
      <h4 id="pubkey-page-fixture" class="text-sm font-medium">variant=page</h4>
      <PubKeyClient
        v-model:fingerprint="pageFingerprint"
        variant="page"
        :message="message"
        :public-keys="publicKeys"
        name="page-fixture"
      />
    </section>
    <section class="grid gap-2" aria-labelledby="pubkey-modal-fixture">
      <h4 id="pubkey-modal-fixture" class="text-sm font-medium">variant=modal</h4>
      <PubKeyClient
        v-model:fingerprint="modalFingerprint"
        variant="modal"
        :message="message"
        :public-keys="publicKeys"
        name="modal-fixture"
      />
    </section>
  </div>

  <div v-else class="grid gap-5">
    <section class="grid gap-2" aria-labelledby="pubkey-loading-fixture">
      <h4 id="pubkey-loading-fixture" class="text-sm font-medium">loading=true</h4>
      <PubKeyClient
        v-model:fingerprint="loadingFingerprint"
        :message="message"
        :public-keys="publicKeys"
        name="loading-fixture"
        loading
        loading-label="固定验证中…"
      />
    </section>
    <section class="grid gap-2" aria-labelledby="pubkey-disabled-fixture">
      <h4 id="pubkey-disabled-fixture" class="text-sm font-medium">disabled=true</h4>
      <PubKeyClient
        v-model:fingerprint="disabledFingerprint"
        :message="message"
        :public-keys="publicKeys"
        name="disabled-fixture"
        disabled
      />
    </section>
  </div>
</template>
