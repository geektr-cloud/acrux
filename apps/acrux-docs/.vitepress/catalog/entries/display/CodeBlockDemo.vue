<script setup lang="ts">
import type { CodeLanguageLoader } from "@geektr.cloud/acrux-ui/display";
import { CodeBlock, registerCodeLanguage } from "@geektr.cloud/acrux-ui/display";

const props = defineProps<{ scenario: string }>();
const plainCode = ["const enabled = true;", 'console.log("plain text");'].join("\n");
const jsonCode = JSON.stringify({ name: "acrux-ui", enabled: true, groups: ["base", "display"] }, null, 2);
const longCode = 'const message = "这是一段用于比较自动换行和横向滚动行为的长文本，所有字符都保留在同一个逻辑行中。";';
const tallCode = Array.from({ length: 12 }, (_, index) => `line ${index + 1}: const value = ${index + 1};`).join("\n");
const rulesCode = 'allow "read"\ndeny "write"';

const demoLanguageLoader: CodeLanguageLoader = async () => ({
  default: [
    {
      name: "acrux-rules",
      scopeName: "source.acrux-rules",
      repository: {},
      patterns: [
        { name: "support.function.acrux-rules", match: "\\b(?:allow|deny)\\b" },
        { name: "string.quoted.double.acrux-rules", match: '"[^"]*"' },
      ],
    },
  ],
});

// 唯一名称避免与内置注册冲突；catch 只兼容开发热更新重复执行模块。
try {
  registerCodeLanguage("acrux-rules", demoLanguageLoader, ["rules-demo"]);
} catch (error) {
  if (!(error instanceof Error && error.message.includes("is already registered"))) throw error;
}
</script>

<template>
  <CodeBlock v-if="props.scenario === 'empty'" :value="null" label="空代码" />
  <CodeBlock v-else-if="props.scenario === 'plain'" :value="plainCode" :copy="false" />
  <CodeBlock v-else-if="props.scenario === 'highlight'" :value="jsonCode" language="json" label="JSON 高亮" />
  <CodeBlock
    v-else-if="props.scenario === 'unknown-language'"
    :value="plainCode"
    language="not-a-language"
    label="未知语言"
    :copy="false"
  />
  <CodeBlock
    v-else-if="props.scenario === 'over-limit'"
    :value="jsonCode"
    language="json"
    label="最多高亮 8 个字符"
    :max-highlight-length="8"
  />
  <div v-else-if="props.scenario === 'collapsible'" class="grid gap-3">
    <CodeBlock :value="plainCode" label="默认折叠" collapsible />
    <CodeBlock :value="plainCode" label="初始展开" collapsible default-expanded />
  </div>
  <div v-else-if="props.scenario === 'wrap'" class="grid gap-3">
    <CodeBlock :value="longCode" label="wrap=true" wrap />
    <CodeBlock :value="longCode" label="wrap=false" :wrap="false" />
  </div>
  <CodeBlock v-else-if="props.scenario === 'max-height'" :value="tallCode" label="最大高度 5rem" max-height="5rem" />
  <div v-else-if="props.scenario === 'actions'" class="grid gap-4">
    <CodeBlock :value="plainCode" />
    <CodeBlock :value="jsonCode" language="json" label="config.json" download download-filename="acrux-config.json" />
    <CodeBlock
      :value="plainCode"
      label="显示下载文件名"
      download
      download-filename="example.txt"
      download-show-filename
    />
  </div>
  <CodeBlock
    v-else-if="props.scenario === 'register-language'"
    :value="rulesCode"
    language="rules-demo"
    label="别名 rules-demo → acrux-rules"
  />
</template>
