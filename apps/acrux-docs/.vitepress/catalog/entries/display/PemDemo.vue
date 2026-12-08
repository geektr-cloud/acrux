<script setup lang="ts">
import { Pem } from "@geektr.cloud/acrux-ui/display";

const props = defineProps<{ scenario: string }>();

const PEM = `-----BEGIN EXAMPLE-----
aGVsbG8gYWNydXgtdWk=
-----END EXAMPLE-----`;
const MALFORMED_PEM = `-----BEGIN CERTIFICATE-----
!!!not-base64!!!
-----END CERTIFICATE-----`;
const encodings = [
  { value: "base64", label: "Base64" },
  { value: "hex", label: "Hex" },
  { value: "hex16", label: "Hex16 · 末 16 位" },
] as const;
const variants = ["raw", "default", "secondary", "destructive", "outline", "ghost", "link"] as const;
</script>

<template>
  <Pem v-if="props.scenario === 'empty'" value="" />
  <Pem v-else-if="props.scenario === 'collapsed'" :value="PEM" />
  <div v-else-if="props.scenario === 'variants'" class="grid justify-items-start gap-2">
    <Pem v-for="variant in variants" :key="variant" :value="PEM" :variant="variant" />
  </div>
  <Pem v-else-if="props.scenario === 'expanded'" :value="PEM" expand />
  <Pem
    v-else-if="props.scenario === 'actions'"
    :value="PEM"
    copy
    download="acrux-demo.pem"
    copy-label="复制示例 PEM"
    download-label="下载示例 PEM"
  />
  <div v-else-if="props.scenario === 'fingerprints'" class="grid gap-3">
    <div v-for="encoding in encodings" :key="encoding.value" class="grid gap-1">
      <span class="text-muted-foreground text-xs">{{ encoding.label }}</span>
      <Pem :value="PEM" :encode="encoding.value" />
    </div>
  </div>
  <Pem
    v-else-if="props.scenario === 'fingerprint-error'"
    :value="MALFORMED_PEM"
    copy
    expand
    fingerprint-error-text="示例指纹计算失败"
  />
</template>
