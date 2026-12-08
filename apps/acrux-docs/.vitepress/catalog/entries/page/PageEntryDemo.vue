<script setup lang="ts">
import { computed, ref } from "vue";
import { PageEntry } from "@geektr.cloud/acrux-ui/page";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Skeleton } from "@geektr.cloud/acrux-ui/ui/skeleton";

const props = defineProps<{ scenario: string }>();
type PageMode = "loading" | "error" | "empty" | "content";
const modes: PageMode[] = ["loading", "error", "empty", "content"];
const stateError = new Error("本地 fixture 请求失败");
const emptyItems = ref<Array<{ id: number; name: string }>>([]);
const contentItems = [{ id: 1, name: "第一项" }];
const eventMessage = ref("尚未触发页面事件");
const mode = ref<PageMode>("content");
const playgroundMessage = ref("尚未触发实验区事件");
const playgroundItems = computed(() => (mode.value === "empty" ? [] : contentItems));
const playgroundError = computed(() => (mode.value === "error" ? stateError : undefined));

const record = (message: string) => {
  eventMessage.value = message;
};
const createFirstItem = () => {
  emptyItems.value = [{ id: 1, name: "本地新建项" }];
  record("create：已加入本地新建项");
};
const retryError = () => {
  record("retry：错误 fixture 保持可见，可重复触发");
};
const runPlaygroundEvent = (event: "create" | "retry") => {
  if (event === "create") mode.value = "content";
  playgroundMessage.value = `${event}：${mode.value}`;
};
</script>

<template>
  <div v-if="props.scenario === 'states'" class="flex flex-col gap-5">
    <PageEntry
      title="加载中的项目"
      description="loading 优先于其他状态"
      loading
      :items="[]"
      @retry="record('loading retry')"
    >
      <p>不会显示的正文</p>
    </PageEntry>
    <PageEntry
      title="加载失败的项目"
      :error="stateError"
      :items="[]"
      error-title="项目获取失败"
      retry-label="重新加载项目"
      @retry="retryError"
    >
      <p>不会显示的正文</p>
    </PageEntry>
    <PageEntry
      title="空项目列表"
      description="items.length 为 0"
      :items="emptyItems"
      empty-title="还没有项目"
      empty-description="使用本地 create fixture 添加第一项。"
      create-label="新建项目"
      @create="createFirstItem"
    >
      <ul class="list-disc pl-5 text-xs">
        <li v-for="item in emptyItems" :key="item.id">{{ item.name }}</li>
      </ul>
    </PageEntry>
    <PageEntry
      title="已有项目"
      description="内容态显示头部刷新与新建"
      :items="contentItems"
      refresh-label="刷新项目"
      create-label="添加项目"
      @retry="record('retry：刷新内容')"
      @create="record('create：添加项目')"
    >
      <ul class="list-disc pl-5 text-xs">
        <li v-for="item in contentItems" :key="item.id">{{ item.name }}</li>
      </ul>
    </PageEntry>
    <p role="status" class="text-xs text-muted-foreground">{{ eventMessage }}</p>
  </div>

  <div v-else-if="props.scenario === 'slots'" class="flex flex-col gap-5">
    <PageEntry title="自定义骨架" loading :items="contentItems" loading-label="读取自定义骨架">
      <template #skeleton>
        <div class="flex gap-2" aria-label="自定义加载占位">
          <Skeleton class="h-16 w-16" /><Skeleton class="h-16 flex-1" />
        </div>
      </template>
      <p>默认正文</p>
    </PageEntry>
    <PageEntry title="自定义错误" :error="stateError" :items="contentItems">
      <template #error>
        <div class="border border-destructive p-4 text-xs">
          自定义错误正文
          <Button type="button" variant="outline" size="sm" class="ml-2" @click="record('自定义错误操作')">处理</Button>
        </div>
      </template>
      <p>默认正文</p>
    </PageEntry>
    <PageEntry title="自定义空态" :items="[]" @create="record('自定义空态 create')">
      <template #empty>
        <div class="border border-dashed p-4 text-xs">
          自定义空态正文
          <Button type="button" variant="secondary" size="sm" class="ml-2" @click="record('自定义空态 create')"
            >添加</Button
          >
        </div>
      </template>
      <p>默认正文</p>
    </PageEntry>
    <PageEntry
      title="内容、操作与工具栏"
      :items="contentItems"
      @create="record('头部 create')"
      @retry="record('头部 retry')"
    >
      <template #actions>
        <Button type="button" variant="outline" size="sm" @click="record('自定义 actions')">导出视图</Button>
      </template>
      <template #toolbar>
        <div class="border-y py-2 text-xs text-muted-foreground">toolbar：仅显示本地项目</div>
      </template>
      <p class="text-xs">default：自定义内容正文。</p>
    </PageEntry>
    <p role="status" class="text-xs text-muted-foreground">{{ eventMessage }}</p>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="flex flex-col gap-3">
    <div class="flex flex-wrap gap-2" aria-label="页面状态控制">
      <Button
        v-for="item in modes"
        :key="item"
        type="button"
        size="sm"
        :variant="mode === item ? 'default' : 'outline'"
        :aria-pressed="mode === item"
        @click="mode = item"
      >
        {{ item }}
      </Button>
    </div>
    <PageEntry
      title="状态迁移 fixture"
      description="create 从空态进入内容态，retry 记录事件"
      :loading="mode === 'loading'"
      :error="playgroundError"
      :items="playgroundItems"
      loading-label="正在读取 fixture"
      empty-title="fixture 为空"
      empty-description="点击新建切换到内容态。"
      error-title="fixture 错误"
      create-label="新建 fixture"
      refresh-label="刷新 fixture"
      retry-label="重试 fixture"
      @create="runPlaygroundEvent('create')"
      @retry="runPlaygroundEvent('retry')"
    >
      <p class="text-xs">当前内容：{{ playgroundItems.map((item) => item.name).join("、") }}</p>
    </PageEntry>
    <p role="status" class="text-xs">{{ playgroundMessage }}</p>
  </div>
</template>
