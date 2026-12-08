<script setup lang="ts">
import { computed } from "vue";
import { CodeBlock } from "@geektr.cloud/acrux-ui/display";
import type { ComponentDescriptor, ReferenceEntry } from "../catalog";
import ReferenceMatrix from "./ReferenceMatrix.vue";

const props = defineProps<{ descriptor: ComponentDescriptor; entry: ReferenceEntry }>();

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

  <section aria-labelledby="reference-install">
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

  <section aria-labelledby="reference-api">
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

  <section aria-labelledby="reference-states">
    <h2 id="reference-states">State Matrix</h2>
    <p>
      每个场景独立初始化，并分别以 dark 和 light 渲染。交互场景使用本地 fixture，不访问真实服务。 使用场景索引跳转到
      dark 矩阵中的对应场景：
    </p>
    <nav aria-label="场景索引" class="component-reference-scenario-nav">
      <ul>
        <li v-for="scenario in entry.scenarios" :key="scenario.id">
          <a :href="`#dark-${scenario.id}`">{{ scenario.title }}</a>
        </li>
      </ul>
    </nav>
    <ReferenceMatrix :entry="entry" theme="dark" />
    <ReferenceMatrix :entry="entry" theme="light" />
  </section>

  <section aria-labelledby="reference-source">
    <h2 id="reference-source">实际运行源码</h2>
    <p>以下代码直接读取本页运行的 SFC；registry 视图只转换约定的公共组件 <code>import</code>：</p>
    <CodeBlock
      label="npm 包入口"
      :value="entry.source"
      language="vue"
      collapsible
      copy
      download
      :download-filename="`${descriptor.id}Demo.vue`"
    />
    <CodeBlock label="registry 安装后的 import" :value="registrySource" language="vue" collapsible copy />
  </section>
</template>
