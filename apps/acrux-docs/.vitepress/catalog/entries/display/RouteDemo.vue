<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute, useRouter, type RouteLocationRaw } from "vue-router";
import { Route } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const route = useRoute();
const router = useRouter();
const variants = ["raw", "default", "secondary", "destructive", "outline", "ghost", "link"] as const;
const variantIndex = ref(0);
const hasTarget = ref(true);
const variant = computed(() => variants[variantIndex.value]);
const playgroundTarget = computed<RouteLocationRaw | null>(() =>
  hasTarget.value ? { path: "/catalog/route/playground", query: { local: "1" } } : null,
);
const nextVariant = () => {
  variantIndex.value = (variantIndex.value + 1) % variants.length;
};
const pushTarget = () => void router.push("/catalog/route/pushed?source=memory");
const replaceTarget = () => void router.replace("/catalog/route/replaced?source=memory");
const goBack = () => router.back();
</script>

<template>
  <div v-if="props.scenario === 'variants'" class="flex max-w-2xl flex-col items-start gap-3">
    <div v-for="item in variants" :key="item" class="flex items-center gap-3">
      <span class="w-20 text-xs">{{ item }}</span>
      <Route :variant="item" :to="`/catalog/route/${item}`">内部路由 {{ item }}</Route>
    </div>
  </div>

  <div v-else-if="props.scenario === 'targets'" class="flex max-w-xl flex-col items-start gap-3">
    <Route to="/memos/memo-42">字符串目标</Route>
    <Route :to="{ path: '/memos/memo-42', query: { from: 'catalog' }, hash: '#details' }" variant="secondary">
      对象目标、query 与 hash
    </Route>
    <span class="text-xs">null 目标：<Route :to="null" /></span>
    <span class="text-xs">空串目标：<Route to="" /></span>
    <Route :to="undefined"><span>无目标时使用自定义默认插槽</span></Route>
    <Route to="/memos/long" class="max-w-xl">
      <span class="break-words">
        链接默认插槽也可以承载长文本；目标仍完全由本地 memory router 解析，不需要真实后端页面。
      </span>
    </Route>
  </div>

  <div v-else-if="props.scenario === 'navigation'" class="flex flex-col items-start gap-3">
    <Route to="/catalog/route/from-router-link" variant="outline">通过 Route 导航</Route>
    <code class="break-all text-xs">当前 memory route：{{ route.fullPath }}</code>
    <div class="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" @click="pushTarget">router.push</Button>
      <Button type="button" variant="outline" size="sm" @click="replaceTarget">router.replace</Button>
      <Button type="button" variant="outline" size="sm" @click="goBack">router.back</Button>
    </div>
    <p class="text-muted-foreground text-xs">动作仅修改内存 history，不加载网络资源。</p>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="flex flex-col items-start gap-3">
    <Route :to="playgroundTarget" :variant="variant" data-playground="route">
      {{ hasTarget ? "存在本地目标" : "无目标自定义内容" }}
    </Route>
    <span class="text-muted-foreground text-xs">variant：{{ variant }}</span>
    <div class="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" @click="hasTarget = !hasTarget">切换 to</Button>
      <Button type="button" variant="outline" size="sm" @click="nextVariant">切换 variant</Button>
    </div>
  </div>
</template>
