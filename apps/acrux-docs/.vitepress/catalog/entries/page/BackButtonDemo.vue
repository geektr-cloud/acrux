<script setup lang="ts">
import { computed, onBeforeUnmount, provide, ref, useId } from "vue";
import { createMemoryHistory, createRouter, routerKey } from "vue-router";
import { BackButton } from "@geektr.cloud/acrux-ui/page";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Input } from "@geektr.cloud/acrux-ui/ui/input";
import { Label } from "@geektr.cloud/acrux-ui/ui/label";

const props = defineProps<{ scenario: string }>();
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: "/:pathMatch(.*)*", component: { render: () => null } }],
});
provide(routerKey, router);

const labelId = useId();
const playgroundLabel = ref("返回项目列表");
const currentPath = computed(() => router.currentRoute.value.fullPath || "/");
const historyMessage = ref("尚未准备历史 fixture");
let savedHistoryState: unknown;
let historyStateSaved = false;
let historyArmed = false;

const restoreDocumentState = () => {
  if (!historyStateSaved || typeof window === "undefined") return;
  window.history.replaceState(savedHistoryState, "", window.location.href);
  savedHistoryState = undefined;
  historyStateSaved = false;
  historyArmed = false;
};

const prepareHistory = async () => {
  restoreDocumentState();
  await router.replace("/projects");
  savedHistoryState = window.history.state;
  historyStateSaved = true;
  const currentState = window.history.state;
  const nextState =
    currentState !== null && typeof currentState === "object" && !Array.isArray(currentState)
      ? { ...currentState, back: "/projects" }
      : { back: "/projects" };
  window.history.replaceState(nextState, "", window.location.href);
  historyArmed = true;
  await router.push("/projects/42");
  historyMessage.value = "已准备 /projects → /projects/42；点击返回上一页";
};

const resetPlayground = async () => {
  restoreDocumentState();
  await router.replace("/projects/7");
};

router.afterEach((to, from) => {
  if (historyArmed && from.fullPath === "/projects/42" && to.fullPath === "/projects") {
    historyMessage.value = "已在 memory router 返回 /projects；文档地址未改变";
    restoreDocumentState();
  }
});

onBeforeUnmount(() => {
  restoreDocumentState();
  router.options.history.destroy();
});
</script>

<template>
  <div v-if="props.scenario === 'states'" class="flex flex-col items-start gap-3">
    <div class="flex flex-wrap items-center gap-3">
      <BackButton to="/projects" label="返回项目列表" />
      <BackButton to="/projects"><span class="underline">自定义返回插槽</span></BackButton>
      <BackButton aria-label="无历史且无 fallback 时禁用" />
    </div>
    <p class="text-xs text-muted-foreground">隔离 memory route：{{ currentPath }}</p>
  </div>

  <div v-else-if="props.scenario === 'history'" class="flex flex-col items-start gap-3">
    <div class="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" @click="prepareHistory">准备本地历史</Button>
      <BackButton to="/projects" label="返回上一页" />
    </div>
    <p class="text-xs">memory route：{{ currentPath }}</p>
    <p role="status" class="text-xs text-muted-foreground">{{ historyMessage }}</p>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="flex max-w-lg flex-col items-start gap-3">
    <div class="flex w-full flex-col gap-1">
      <Label :for="labelId">返回文案</Label>
      <Input :id="labelId" v-model="playgroundLabel" />
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" @click="resetPlayground">重置到详情 fixture</Button>
      <BackButton to="/projects" :label="playgroundLabel" />
    </div>
    <p role="status" class="text-xs">隔离 memory route：{{ currentPath }}</p>
  </div>
</template>
