<script setup lang="ts">
import { reactive, ref } from "vue";
import type { AsyncStatus } from "@geektr.cloud/acrux-core";
import { EntitySelect } from "@geektr.cloud/acrux-ui/fields";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

type Entity = {
  id: string;
  title: string;
  summary: string;
  active: boolean;
};

const props = defineProps<{ scenario: string }>();
const entities: Entity[] = [
  { id: "entity-alpha", title: "阿尔法服务", summary: "生产 · 核心", active: true },
  { id: "entity-beta", title: "贝塔 Worker", summary: "预发 · 报告", active: true },
  { id: "entity-gamma", title: "伽马归档", summary: "已停用 · 历史", active: false },
];
const transformEntity = (item: Entity) => ({
  id: item.id,
  searchText: `${item.title} ${item.summary}`,
  title: item.title,
  summary: item.summary,
});
const activeOnly = (item: Entity) => item.active;

const readyStatus: AsyncStatus = reactive({ loading: false, error: null });
const loadingStatus: AsyncStatus = reactive({ loading: true, error: null });
const errorStatus: AsyncStatus = reactive({ loading: false, error: new Error("确定的本地 fixture 错误") });
const playgroundStatus: AsyncStatus = reactive({ loading: false, error: null });

const loadingValue = ref<string[]>(["entity-alpha"]);
const errorValue = ref<string[]>(["entity-alpha"]);
const emptyValue = ref<string[]>([]);
const readonlyValue = ref<string[]>(["entity-alpha", "entity-gamma"]);
const searchValue = ref<string[]>([]);
const staleValue = ref<string[]>(["entity-alpha", "stale-local-001", "stale-local-002"]);
const selectAllValue = ref<string[]>([]);
const disabledValue = ref<string[]>(["entity-beta"]);
const playgroundValue = ref<string[]>(["entity-beta"]);
const playgroundEditable = ref(true);

const setPlaygroundState = (state: "ready" | "loading" | "error") => {
  playgroundStatus.loading = state === "loading";
  playgroundStatus.error = state === "error" ? new Error("本地命令模拟错误") : null;
};
const addPlaygroundStale = () => {
  if (!playgroundValue.value.includes("stale-local-playground")) {
    playgroundValue.value = [...playgroundValue.value, "stale-local-playground"];
  }
};
</script>

<template>
  <div v-if="props.scenario === 'loading'" class="max-w-md">
    <EntitySelect
      v-model="loadingValue"
      :items="entities"
      :status="loadingStatus"
      :transform-fn="transformEntity"
      aria-label="加载中的实体"
    />
  </div>

  <div v-else-if="props.scenario === 'error'" class="max-w-md">
    <EntitySelect
      v-model="errorValue"
      :items="entities"
      :status="errorStatus"
      :transform-fn="transformEntity"
      error-text="本地 fixture：候选实体加载失败"
      aria-label="加载失败的实体"
    />
  </div>

  <div v-else-if="props.scenario === 'empty'" class="max-w-md">
    <EntitySelect
      v-model="emptyValue"
      :items="[]"
      :status="readyStatus"
      :transform-fn="transformEntity"
      empty-text="暂无可选实体"
      placeholder="没有已选实体"
      aria-label="空实体集合"
    />
  </div>

  <div v-else-if="props.scenario === 'readonly'" class="max-w-md">
    <EntitySelect
      v-model="readonlyValue"
      :items="entities"
      :status="readyStatus"
      :transform-fn="transformEntity"
      :editable="false"
      aria-label="只读实体"
    />
  </div>

  <div v-else-if="props.scenario === 'search-empty'" class="flex max-w-md flex-col gap-2">
    <EntitySelect
      v-model="searchValue"
      :items="entities"
      :status="readyStatus"
      :transform-fn="transformEntity"
      search-label="搜索本地实体"
      search-placeholder="输入：不存在"
      empty-text="没有匹配的本地实体"
      aria-label="可搜索实体"
    />
    <span class="text-xs text-muted-foreground">点击选择按钮打开，再输入“不存在”；关闭后搜索词会重置。</span>
  </div>

  <div v-else-if="props.scenario === 'stale-cleanup'" class="flex max-w-md flex-col gap-2">
    <EntitySelect
      v-model="staleValue"
      :items="entities"
      :status="readyStatus"
      :transform-fn="transformEntity"
      cleanup-text="清理两个失效项"
      aria-label="含失效 id 的实体"
    />
    <output aria-live="polite" class="text-xs break-all text-muted-foreground">{{ staleValue.join("、") }}</output>
  </div>

  <div v-else-if="props.scenario === 'select-all'" class="flex max-w-md flex-col gap-2">
    <EntitySelect
      v-model="selectAllValue"
      :items="entities"
      :status="readyStatus"
      :transform-fn="transformEntity"
      :pre-filter-fn="activeOnly"
      select-all-text="全选当前筛选结果"
      aria-label="全选当前实体结果"
    />
    <output aria-live="polite" class="text-xs text-muted-foreground">{{
      selectAllValue.join("、") || "未选择"
    }}</output>
    <span class="text-xs text-muted-foreground">打开后点击全选；已停用的伽马归档不会加入。</span>
  </div>

  <div v-else-if="props.scenario === 'disabled'" class="flex max-w-md flex-col gap-2">
    <EntitySelect
      v-model="disabledValue"
      :items="entities"
      :status="readyStatus"
      :transform-fn="transformEntity"
      :editable="false"
      :cleanup-enabled="false"
      aria-label="不可编辑实体"
    />
    <span class="text-xs text-muted-foreground">以 editable=false 禁止编辑；没有 disabled prop。</span>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="flex max-w-lg flex-col gap-3">
    <div class="flex flex-wrap gap-2" aria-label="本地 EntitySelect 状态命令">
      <Button type="button" variant="outline" size="sm" @click="setPlaygroundState('ready')">正常</Button>
      <Button type="button" variant="outline" size="sm" @click="setPlaygroundState('loading')">模拟加载</Button>
      <Button type="button" variant="outline" size="sm" @click="setPlaygroundState('error')">模拟错误</Button>
      <Button type="button" variant="outline" size="sm" @click="playgroundEditable = !playgroundEditable">
        {{ playgroundEditable ? "切换只读" : "允许编辑" }}
      </Button>
      <Button type="button" variant="outline" size="sm" @click="addPlaygroundStale">加入失效 id</Button>
      <Button type="button" variant="outline" size="sm" @click="playgroundValue = []">清空</Button>
    </div>
    <EntitySelect
      v-model="playgroundValue"
      :items="entities"
      :status="playgroundStatus"
      :transform-fn="transformEntity"
      :editable="playgroundEditable"
      aria-label="EntitySelect 实验区"
    />
    <output aria-live="polite" class="text-xs break-all text-muted-foreground">
      model={{ JSON.stringify(playgroundValue) }}
    </output>
  </div>
</template>
