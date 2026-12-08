<script setup lang="ts">
import { computed, provide, ref } from "vue";
import { createMemoryHistory, createRouter, routerKey } from "vue-router";
import { PageDetail } from "@geektr.cloud/acrux-ui/page";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Skeleton } from "@geektr.cloud/acrux-ui/ui/skeleton";

const props = defineProps<{ scenario: string }>();
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: "/:pathMatch(.*)*", component: { render: () => null } }],
});
provide(routerKey, router);

type PageMode = "loading" | "error" | "empty" | "content";
const modes: PageMode[] = ["loading", "error", "empty", "content"];
const stateError = new Error("本地详情 fixture 请求失败");
const eventMessage = ref("尚未触发详情事件");
const mode = ref<PageMode>("content");
const playgroundMessage = ref("尚未触发实验区 retry");
const playgroundError = computed(() => (mode.value === "error" ? stateError : undefined));
const currentPath = computed(() => router.currentRoute.value.fullPath || "/");

const retryPlayground = () => {
  playgroundMessage.value = `retry：${mode.value}`;
  if (mode.value === "error") mode.value = "content";
};
</script>

<template>
  <div v-if="props.scenario === 'states'" class="flex flex-col gap-5">
    <PageDetail
      title="加载中的详情"
      description="loading 优先于其他状态"
      back-to="/projects"
      back-label="返回项目"
      loading
      empty
      loading-label="正在读取详情"
      @retry="eventMessage = 'loading retry'"
    >
      <p>不会显示的详情</p>
    </PageDetail>
    <PageDetail
      title="加载失败的详情"
      back-to="/projects"
      :error="stateError"
      empty
      error-title="详情获取失败"
      retry-label="重新读取详情"
      @retry="eventMessage = 'retry：错误详情'"
    >
      <p>不会显示的详情</p>
    </PageDetail>
    <PageDetail
      title="不存在的详情"
      back-to="/projects"
      empty
      empty-title="详情不存在"
      empty-description="该记录可能已被删除。"
      @retry="eventMessage = 'retry：空详情'"
    >
      <p>不会显示的详情</p>
    </PageDetail>
    <PageDetail
      title="项目详情"
      description="内容态头部显示重试操作"
      back-to="/projects"
      back-label="返回项目列表"
      retry-label="刷新详情"
      @retry="eventMessage = 'retry：刷新详情内容'"
    >
      <article class="border p-3 text-xs">第一张详情卡片</article>
      <article class="border p-3 text-xs">第二张详情卡片</article>
    </PageDetail>
    <p role="status" class="text-xs text-muted-foreground">{{ eventMessage }}</p>
  </div>

  <div v-else-if="props.scenario === 'slots'" class="flex flex-col gap-5">
    <PageDetail title="自定义详情骨架" back-to="/projects" loading loading-label="读取自定义详情骨架">
      <template #skeleton>
        <div class="grid grid-cols-2 gap-2" aria-label="自定义详情加载占位">
          <Skeleton class="h-20" /><Skeleton class="h-20" />
        </div>
      </template>
      <p>默认详情</p>
    </PageDetail>
    <PageDetail title="自定义详情错误" back-to="/projects" :error="stateError">
      <template #error>
        <div class="border border-destructive p-4 text-xs">自定义错误：记录不可用。</div>
      </template>
      <p>默认详情</p>
    </PageDetail>
    <PageDetail title="自定义详情空态" back-to="/projects" empty>
      <template #empty>
        <div class="border border-dashed p-4 text-xs">自定义空态：没有对应记录。</div>
      </template>
      <p>默认详情</p>
    </PageDetail>
    <PageDetail title="自定义详情操作与正文" back-to="/projects" @retry="eventMessage = '头部 retry'">
      <template #actions>
        <Button type="button" variant="outline" size="sm" @click="eventMessage = '自定义 actions'">编辑记录</Button>
      </template>
      <article class="border p-3 text-xs">default：第一段详情。</article>
      <article class="border p-3 text-xs">default：第二段详情。</article>
    </PageDetail>
    <p role="status" class="text-xs text-muted-foreground">{{ eventMessage }}</p>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="flex flex-col gap-3">
    <div class="flex flex-wrap gap-2" aria-label="详情状态控制">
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
    <PageDetail
      title="详情状态迁移 fixture"
      description="错误态 retry 后回到内容态"
      back-to="/projects"
      back-label="返回本地项目列表"
      :loading="mode === 'loading'"
      :error="playgroundError"
      :empty="mode === 'empty'"
      loading-label="正在读取详情 fixture"
      empty-title="详情 fixture 为空"
      empty-description="使用场景控件切换页面状态。"
      error-title="详情 fixture 错误"
      retry-label="重试详情 fixture"
      @retry="retryPlayground"
    >
      <p class="text-xs">详情正文与纵向布局。</p>
      <p class="text-xs">本地 memory route：{{ currentPath }}</p>
    </PageDetail>
    <p role="status" class="text-xs">{{ playgroundMessage }}</p>
  </div>
</template>
