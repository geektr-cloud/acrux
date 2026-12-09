<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { CodeBlock } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { acruxUiReleaseLine, componentKey } from "../catalog";
import type { ComponentDescriptor, PreviewTheme, ReferenceEntry } from "../catalog";
import ReferenceMatrix from "./ReferenceMatrix.vue";

const props = defineProps<{ descriptor: ComponentDescriptor; entry: ReferenceEntry }>();

type CodeMode = "npm" | "registry";

const previewTheme = ref<PreviewTheme>("dark");
const codeMode = ref<CodeMode>("registry");
const themeLabelId = `${useId()}-preview-theme`;
const codeModeLabelId = `${useId()}-code-mode`;

const registrySource = computed(() =>
  props.entry.source
    .replaceAll("@geektr.cloud/acrux-ui/ui/", "@/components/ui/")
    .replaceAll(/@geektr\.cloud\/acrux-ui\/(base|display|fields|page|actions)/g, "@/components/acrux-ui/$1"),
);

const installCommand = computed(() => {
  if (codeMode.value === "npm") return "pnpm add @geektr.cloud/acrux-ui";
  return props.descriptor.group === "primitives"
    ? `pnpx shadcn-vue add ${props.descriptor.id}`
    : `pnpx shadcn-vue add @acrux/${props.descriptor.group}`;
});
const source = computed(() => (codeMode.value === "npm" ? props.entry.source : registrySource.value));
</script>

<template>
  <p class="component-reference-summary">{{ entry.summary }}</p>
  <p class="component-reference-key">
    <code>{{ componentKey(descriptor.relatedGroup ?? descriptor.group, descriptor.id) }}</code>
    <span class="component-reference-key-separator" aria-hidden="true">·</span>
    <span class="component-reference-release">发布线 {{ acruxUiReleaseLine }}</span>
  </p>

  <section class="component-reference-section" aria-labelledby="reference-states">
    <h2 id="reference-states">组件展示</h2>
    <div class="component-reference-preview-toolbar">
      <nav aria-label="场景索引" class="component-reference-scenario-nav">
        <ul>
          <li v-for="scenario in entry.scenarios" :key="scenario.id">
            <a class="component-reference-scenario-link" :href="`#reference-scenario-${scenario.id}`">
              {{ scenario.title }}
            </a>
          </li>
        </ul>
      </nav>
      <div class="component-reference-preview-controls">
        <span :id="themeLabelId" class="component-reference-theme-label">主题</span>
        <div role="group" :aria-labelledby="themeLabelId">
          <Button
            type="button"
            size="xs"
            :variant="previewTheme === 'dark' ? 'default' : 'outline'"
            :aria-pressed="previewTheme === 'dark'"
            @click="previewTheme = 'dark'"
          >
            Dark
          </Button>
          <Button
            type="button"
            size="xs"
            :variant="previewTheme === 'light' ? 'default' : 'outline'"
            :aria-pressed="previewTheme === 'light'"
            @click="previewTheme = 'light'"
          >
            Light
          </Button>
        </div>
      </div>
    </div>
    <ReferenceMatrix :entry="entry" :theme="previewTheme" />
  </section>

  <section class="component-reference-section" aria-labelledby="reference-source">
    <h2 id="reference-source">代码</h2>
    <div class="component-reference-code-controls">
      <span :id="codeModeLabelId" class="component-reference-theme-label">分发</span>
      <div role="group" :aria-labelledby="codeModeLabelId">
        <Button
          type="button"
          size="xs"
          :variant="codeMode === 'registry' ? 'default' : 'outline'"
          :aria-pressed="codeMode === 'registry'"
          @click="codeMode = 'registry'"
        >
          registry
        </Button>
        <Button
          type="button"
          size="xs"
          :variant="codeMode === 'npm' ? 'default' : 'outline'"
          :aria-pressed="codeMode === 'npm'"
          @click="codeMode = 'npm'"
        >
          npm
        </Button>
      </div>
    </div>
    <div class="component-reference-source">
      <CodeBlock
        :key="`${codeMode}-install`"
        :label="`${codeMode} 安装`"
        :value="installCommand"
        language="bash"
        copy
      />
      <CodeBlock
        :key="`${codeMode}-source`"
        :label="`${codeMode} 源码`"
        :value="source"
        language="vue"
        max-height="24rem"
        copy
      />
    </div>
  </section>

  <section class="component-reference-section" aria-labelledby="reference-api">
    <h2 id="reference-api">公共契约</h2>
    <div class="component-reference-api-scroll" tabindex="0" role="region" aria-label="公共契约表格">
      <table>
        <thead>
          <tr>
            <th scope="col">名称</th>
            <th scope="col">类型</th>
            <th scope="col">说明</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in entry.api" :key="`${item.kind}-${item.name}`">
            <td>
              <code>{{ item.name }}</code>
            </td>
            <td>{{ item.kind }}</td>
            <td>{{ item.description }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
