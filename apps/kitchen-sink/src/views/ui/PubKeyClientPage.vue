<script setup lang="ts">
import { ref } from "vue";
import { PubKeyClient, type PubKeyClientSubmitPayload } from "@acrux/auth";
import { Text } from "@acrux/ui/base";
import { Notice } from "@acrux/ui/display";
import { BackButton } from "@acrux/ui/page";
import {
  PUBKEY_CLIENT_DEMO_KEYS,
  PUBKEY_CLIENT_DEMO_LABEL,
  PUBKEY_CLIENT_DEMO_MESSAGE,
  PUBKEY_CLIENT_DEMO_SUBMIT_MESSAGE,
} from "./pubkey-client-demo-data";

const fingerprint = ref("");
const submitted = ref(false);

const onSubmit = (_payload: PubKeyClientSubmitPayload) => {
  // DEMO ONLY：不请求 resolver / 注册接口，不伪造验签结果。
  submitted.value = true;
};
</script>

<template>
  <PubKeyClient
    v-model:fingerprint="fingerprint"
    variant="page"
    :message="PUBKEY_CLIENT_DEMO_MESSAGE"
    :public-keys="PUBKEY_CLIENT_DEMO_KEYS"
    submit-label="演示提交"
    @submit="onSubmit"
  >
    <template #guide>
      <div class="grid gap-6">
        <BackButton :to="{ name: 'ui-demo' }" label="返回 /ui" class="w-fit justify-self-start" />
        <Text variant="h1" class="text-2xl">OpenPGP 签名演示</Text>
      </div>
    </template>
    <template #page-aside>
      <div class="grid gap-3">
        <Notice tone="info" :title="PUBKEY_CLIENT_DEMO_LABEL">固定 mock 数据；不联网、不验签。</Notice>
        <Text variant="muted" class="text-sm text-muted-foreground">
          核对内容与公钥，在本地生成签名，再粘贴结果完成演示提交。
        </Text>
        <Notice v-if="submitted" tone="success" title="演示提交">
          {{ PUBKEY_CLIENT_DEMO_SUBMIT_MESSAGE }}
        </Notice>
      </div>
    </template>
  </PubKeyClient>
</template>
