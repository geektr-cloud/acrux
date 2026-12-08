<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { CodeBlock } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import type { ComponentDescriptor, PreviewTheme, ReferenceEntry } from "../catalog";
import ReferenceMatrix from "./ReferenceMatrix.vue";

const props = defineProps<{ descriptor: ComponentDescriptor; entry: ReferenceEntry }>();

const previewTheme = ref<PreviewTheme>("dark");
const themeLabelId = `${useId()}-preview-theme`;

const registrySource = computed(() =>
  props.entry.source
    .replaceAll("@geektr.cloud/acrux-ui/ui/", "@/components/ui/")
    .replaceAll(/@geektr\.cloud\/acrux-ui\/(base|display|fields|page|actions)/g, "@/components/acrux-ui/$1"),
);

const npmInstall = "pnpm add @geektr.cloud/acrux-ui";
const registryInstall = computed(() =>
  props.descriptor.group === "primitives"
    ? `pnpx shadcn-vue add ${props.descriptor.id}`
    : `pnpx shadcn-vue add @acrux/${props.descriptor.group}`,
);
</script>

<template>
  <p class="component-reference-summary">{{ entry.summary }}</p>

  <section class="component-reference-section" aria-labelledby="reference-install">
    <h2 id="reference-install">安装</h2>
    <p>选择版本化 npm 依赖，或把可编辑源码安装到你的项目中：</p>
    <div class="component-reference-install">
      <CodeBlock label="npm · source-only 包" :value="npmInstall" language="bash" copy />
      <CodeBlock label="shadcn-vue · 可编辑源码" :value="registryInstall" language="bash" copy />
    </div>
    <p class="component-reference-note">
      npm 包由宿主构建工具编译；registry 把源码写入你的项目。主题、Tailwind 扫描和运行时配置见
      <a href="/packages/registry">UI Registry 指南</a>。
    </p>
    <p v-if="descriptor.group !== 'primitives'" class="component-reference-note">
      Registry 按组安装；本页所属的 <code>@acrux/{{ descriptor.group }}</code> 会解析 manifest
      声明的跨组与基础原语依赖。
    </p>
  </section>

  <section class="component-reference-section" aria-labelledby="reference-api">
    <h2 id="reference-api">公共契约</h2>
    <p>下表列出本页组件或流程 helper 的公共输入、事件、插槽和函数：</p>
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

  <section class="component-reference-section" aria-labelledby="reference-states">
    <h2 id="reference-states">State Matrix</h2>
    <p>每个场景独立初始化。使用主题按钮切换同一份 Demo，交互状态不会因主题切换而重置。</p>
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
    <h2 id="reference-source">实际运行源码</h2>
    <p>以下代码直接读取本页运行的 SFC；registry 视图只转换约定的公共组件 <code>import</code>：</p>
    <div class="component-reference-source">
      <CodeBlock label="npm 包入口" :value="entry.source" language="vue" collapsible copy />
      <CodeBlock label="registry 安装后的 import" :value="registrySource" language="vue" collapsible copy />
    </div>
  </section>
</template>
