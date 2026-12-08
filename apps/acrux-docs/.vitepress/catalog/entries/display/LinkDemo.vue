<script setup lang="ts">
import { computed, ref } from "vue";
import { Link as LinkDisplay } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const variants = ["raw", "default", "secondary", "destructive", "outline", "ghost", "link"] as const;
const hrefSamples: (string | null | undefined)[] = [
  "https://example.com/acrux/local-playground",
  "javascript:alert(1)",
  "https://[",
  null,
];
const variantIndex = ref(0);
const hrefIndex = ref(0);
const variant = computed(() => variants[variantIndex.value]);
const href = computed(() => hrefSamples[hrefIndex.value]);
const nextVariant = () => {
  variantIndex.value = (variantIndex.value + 1) % variants.length;
};
const nextHref = () => {
  hrefIndex.value = (hrefIndex.value + 1) % hrefSamples.length;
};
</script>

<template>
  <div v-if="props.scenario === 'variants'" class="flex max-w-2xl flex-col items-start gap-3">
    <LinkDisplay href="https://example.com/acrux/raw" label="raw" />
    <LinkDisplay variant="default" href="https://example.com/acrux/default" label="default" />
    <LinkDisplay variant="secondary" href="https://example.com/acrux/secondary" label="secondary" />
    <LinkDisplay variant="destructive" href="https://example.com/acrux/destructive" label="destructive" />
    <LinkDisplay variant="outline" href="https://example.com/acrux/outline" label="outline" />
    <LinkDisplay variant="ghost" href="https://example.com/acrux/ghost" label="ghost" />
    <LinkDisplay variant="link" href="https://example.com/acrux/link" label="link" />
  </div>

  <div v-else-if="props.scenario === 'values'" class="flex max-w-xl flex-col items-start gap-3">
    <span class="text-xs">undefined：<LinkDisplay /></span>
    <span class="text-xs">null：<LinkDisplay :href="null" /></span>
    <span class="text-xs">空串：<LinkDisplay href="" /></span>
    <LinkDisplay href="javascript:alert(1)" label="危险协议只显示文本" variant="destructive" />
    <LinkDisplay href="https://[" label="不可解析 URL 只显示文本" variant="secondary" />
    <LinkDisplay href="/memos/local?from=catalog#details" label="相对地址保留为链接" variant="outline" />
    <p class="text-muted-foreground text-xs">非法值仍保留复制按钮；示例不会自动访问这些地址。</p>
  </div>

  <div v-else-if="props.scenario === 'content'" class="flex max-w-xl flex-col items-start gap-3">
    <LinkDisplay href="https://example.com/no-label" />
    <LinkDisplay
      href="https://example.com/acrux/copy-feedback"
      label="自定义复制与新窗口提示"
      copy-label="复制示例地址"
      copied-text="地址复制成功"
      copy-failed-text="地址复制失败，请检查剪贴板权限"
      new-window-hint="（将在新的浏览上下文打开）"
    />
    <div class="w-72">
      <LinkDisplay
        class="w-full"
        variant="secondary"
        href="https://example.com/a/very/long/path/that/remains/copyable/abcdefghijklmnopqrstuvwxyz/0123456789"
        label="很长的链接标签会在受限容器中截断，但原始 href 仍完整用于访问和复制"
      />
    </div>
    <p class="text-muted-foreground text-xs">点击第二个链接旁的复制图标，可观察成功或失败状态。</p>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="flex flex-col items-start gap-3">
    <LinkDisplay :href="href" :variant="variant" label="本地 playground" data-playground="link" />
    <span class="text-muted-foreground text-xs"
      >href 样本 {{ hrefIndex + 1 }} / {{ hrefSamples.length }}；variant：{{ variant }}</span
    >
    <div class="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" @click="nextHref">切换 href</Button>
      <Button type="button" variant="outline" size="sm" @click="nextVariant">切换 variant</Button>
    </div>
  </div>
</template>
