<script setup lang="ts">
import { ref } from "vue";
import { RouterLink } from "vue-router";
import { PubKeyClient, type PubKeyClientSubmitPayload } from "@acrux/auth";
import { X } from "@lucide/vue";
import { Notice } from "@acrux/ui/display";
import { IconBtn, Text } from "@acrux/ui/base";
import { Button } from "@acrux/ui/ui/button";
import { Card, CardContent } from "@acrux/ui/ui/card";
import {
  PUBKEY_CLIENT_DEMO_KEYS,
  PUBKEY_CLIENT_DEMO_LABEL,
  PUBKEY_CLIENT_DEMO_MESSAGE,
  PUBKEY_CLIENT_DEMO_NOTICE,
  PUBKEY_CLIENT_DEMO_SUBMIT_MESSAGE,
} from "./pubkey-client-demo-data";

const dialog = ref<HTMLDialogElement | null>(null);
const fingerprint = ref("");
const submitted = ref(false);

const openModal = () => {
  submitted.value = false;
  dialog.value?.showModal();
};

const closeModal = () => {
  dialog.value?.close();
};

const onSubmit = (_payload: PubKeyClientSubmitPayload) => {
  // DEMO ONLY：不请求 resolver / 注册接口，不伪造验签结果。
  submitted.value = true;
};
</script>

<template>
  <Card>
    <CardContent class="flex flex-col gap-3">
      <div class="flex flex-col gap-1">
        <Text variant="h2" class="text-sm font-medium">PubKeyClient · 双形态</Text>
        <Text variant="muted" class="text-muted-foreground text-xs"
          >{{ PUBKEY_CLIENT_DEMO_LABEL }} · {{ PUBKEY_CLIENT_DEMO_NOTICE }}</Text
        >
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" size="sm" @click="openModal">打开大模态</Button>
        <Button as-child variant="secondary" size="sm">
          <RouterLink :to="{ name: 'ui-pubkey-client-page' }">进入整页示例</RouterLink>
        </Button>
      </div>

      <dialog
        ref="dialog"
        aria-label="PubKeyClient 模态示例"
        class="m-auto max-h-[92vh] w-[min(56rem,calc(100vw-2rem))] max-w-[calc(100vw-2rem)] border border-border bg-card p-0 text-foreground backdrop:bg-black/50"
        @close="submitted = false"
      >
        <div class="flex max-h-[92vh] flex-col">
          <header class="flex shrink-0 items-center justify-between gap-2 border-b border-border px-5 py-3">
            <div class="flex flex-col gap-0.5">
              <Text variant="h3" class="text-sm font-medium">{{ PUBKEY_CLIENT_DEMO_LABEL }} · modal</Text>
              <Text variant="muted" class="text-muted-foreground text-xs"
                >原生 dialog + showModal()；关闭用 Esc 或右侧按钮。</Text
              >
            </div>
            <IconBtn :icon="X" aria-label="关闭 PubKeyClient 模态" class="shrink-0" @click="closeModal" />
          </header>

          <div class="min-h-0 flex-1 overflow-y-auto p-5">
            <PubKeyClient
              v-model:fingerprint="fingerprint"
              variant="modal"
              :message="PUBKEY_CLIENT_DEMO_MESSAGE"
              :public-keys="PUBKEY_CLIENT_DEMO_KEYS"
              submit-label="演示提交"
              @submit="onSubmit"
            />
            <Notice v-if="submitted" tone="success" title="演示提交" class="mt-3">
              {{ PUBKEY_CLIENT_DEMO_SUBMIT_MESSAGE }}
            </Notice>
          </div>
        </div>
      </dialog>
    </CardContent>
  </Card>
</template>

<style scoped>
dialog:modal,
dialog::backdrop {
  overscroll-behavior: contain;
}
</style>
