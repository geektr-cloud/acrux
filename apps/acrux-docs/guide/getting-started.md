# 快速开始

本指南面向已有 Vue 项目的开发者。完成后，你可以安装 `@geektr.cloud/acrux-core`，渲染一个带加载、错误和重试状态的组件，并在浏览器中验证结果。本指南不创建数据库、实体或 Hono 路由；这些任务分别见 [server 参考](/packages/server)和 [core 集合参考](/packages/core#集合抽象)。

## 准备工作

开始之前，确认你的项目满足以下条件：

- Node.js 版本为 `^22.12.0`、`^24.0.0` 或 `>=26.0.0`。
- 已安装 pnpm。
- 已有 Vue `^3.5.0` 与 Vite 项目，能够编译 Vue 单文件组件（SFC）。
- `package.json` 已定义开发服务器脚本，例如 `dev`。

Acrux core 是 source-only 包，入口直接指向 TypeScript 源码。Vite 会把它作为依赖源码编译，不需要先构建包或创建 `dist` 目录。

## 1. 安装 core

在项目根目录运行以下命令：

```bash
pnpm add @geektr.cloud/acrux-core @vueuse/core @standard-schema/spec
```

该命令安装 core 及其必需的 peer dependencies。现有 Vue 项目已经提供另一个必需的 peer dependency `vue`。

可选：如果还要通过 `useHonoApi` 调用 Hono RPC，安装 Hono：

```bash
pnpm add hono
```

## 2. 创建异步状态组件

新建 `src/components/ProfileStatus.vue`，并加入以下内容：

```vue
<script setup lang="ts">
import { useAsyncState } from "@geektr.cloud/acrux-core";

const fetchProfile = async () => ({ name: "Acrux" });

const [profile, status, reload] = useAsyncState(fetchProfile, { name: "" }, { immediate: true });
</script>

<template>
  <p v-if="status.loading" role="status">加载中…</p>
  <p v-else-if="status.error" role="alert">
    {{ String(status.error) }}
  </p>
  <p v-else>你好，{{ profile.name }}</p>

  <button type="button" :disabled="status.loading" @click="reload">重新加载</button>
</template>
```

`immediate: true` 让组件创建时执行 `fetchProfile`。`profile` 保存结果，`status.loading` 和 `status.error` 描述请求状态，`reload` 重新执行请求。

## 3. 渲染组件

在 `src/App.vue` 中导入并渲染 `ProfileStatus`：

```vue
<script setup lang="ts">
import ProfileStatus from "./components/ProfileStatus.vue";
</script>

<template>
  <main>
    <h1>第一个 Acrux 组件</h1>
    <ProfileStatus />
  </main>
</template>
```

## 4. 启动开发服务器

在项目根目录启动开发服务器：

```bash
pnpm dev
```

## 5. 验证结果

打开终端输出的本地地址。页面显示“你好，Acrux”和 **重新加载** 按钮；选择 **重新加载** 会再次执行 `fetchProfile`。

如果构建工具报告无法处理依赖中的 `.ts` 文件，检查 Vite 是否直接解析包的 `exports` 入口，以及 TypeScript 配置是否允许源码入口。不要为 core 添加构建步骤或补建 `dist`。

## 下一步

根据你要实现的功能继续阅读：

- 要管理真实请求、校验或缓存集合，参见 [core 参考](/packages/core)。
- 要创建与前端集合对应的 Hono 路由，参见 [server 参考](/packages/server)。
- 要添加页面外壳、字段或展示组件，参见[组件参考](/components/)和 [UI Registry 指南](/packages/registry)。
