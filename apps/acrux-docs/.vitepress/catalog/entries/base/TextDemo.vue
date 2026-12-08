<script setup lang="ts">
import { ref } from "vue";
import { Text } from "@geektr.cloud/acrux-ui/base";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const headings = ["h1", "h2", "h3", "h4", "section", "subsection"] as const;
const bodyVariants = ["body", "lead", "large", "small", "muted"] as const;
const variants = [
  "h1",
  "h2",
  "h3",
  "h4",
  "section",
  "subsection",
  "body",
  "lead",
  "large",
  "small",
  "muted",
  "blockquote",
  "list",
  "inlineCode",
] as const;
const playgroundVariant = ref<(typeof variants)[number]>("body");
const nextVariant = () => {
  const index = variants.indexOf(playgroundVariant.value);
  playgroundVariant.value = variants[(index + 1) % variants.length] ?? "body";
};
</script>

<template>
  <div v-if="props.scenario === 'headings'" class="flex flex-col gap-2">
    <Text v-for="variant in headings" :key="variant" :variant="variant">{{ variant }} · 页面结构标题</Text>
  </div>
  <div v-else-if="props.scenario === 'body'" class="flex flex-col gap-2">
    <Text v-for="variant in bodyVariants" :key="variant" :variant="variant">{{ variant }} · 紧凑正文示例</Text>
  </div>
  <div v-else-if="props.scenario === 'blocks'" class="flex flex-col gap-3">
    <Text variant="blockquote">blockquote · 引用一段有来源的说明。</Text>
    <Text variant="list" aria-label="列表变体示例">
      <li>list · 第一项</li>
      <li>第二项</li>
    </Text>
    <Text variant="body">行内代码：<Text variant="inlineCode">pnpm test:run</Text></Text>
  </div>
  <div v-else-if="props.scenario === 'overrides'" class="flex flex-col gap-3">
    <Text variant="h1" as="article" class="text-sm tracking-normal" role="note">
      h1 变体样式被调整，根标签改为 article。
    </Text>
    <Text as="output" class="font-mono">body 变体改用 output 标签。</Text>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="flex flex-col items-start gap-3">
    <Text :variant="playgroundVariant">
      <template v-if="playgroundVariant === 'list'">
        <li>第一项</li>
        <li>第二项</li>
      </template>
      <span v-else>{{ playgroundVariant }} · 受控排版内容</span>
    </Text>
    <Button type="button" variant="outline" size="sm" @click="nextVariant">
      当前 {{ playgroundVariant }}，切换下一项
    </Button>
  </div>
</template>
