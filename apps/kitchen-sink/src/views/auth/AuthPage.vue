<script setup lang="ts">
import { PageEntry } from "@geektr.cloud/acrux-ui/page";
import PasskeyDemo from "./PasskeyDemo.vue";
import PubKeyPasskeyDemo from "./PubKeyPasskeyDemo.vue";
</script>

<template>
  <PageEntry
    title="认证验证"
    description="通过当前 Worker 的真实接口验证 Passkey 注册与 PGP 授权流程。"
    :items="['authentication']"
  >
    <div class="flex flex-col gap-4">
      <PubKeyPasskeyDemo />
      <PasskeyDemo />
    </div>
  </PageEntry>
</template>
