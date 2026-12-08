<script setup lang="ts">
import { ref } from "vue";
import { Star } from "@lucide/vue";
import { Badge } from "@geektr.cloud/acrux-ui/ui/badge";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@geektr.cloud/acrux-ui/ui/card";

const props = defineProps<{ scenario: string }>();
const playgroundSize = ref<"default" | "sm">("default");
const detailsOpen = ref(false);
</script>

<template>
  <Card v-if="props.scenario === 'structure'" class="w-full max-w-md">
    <CardHeader>
      <CardTitle>发布计划</CardTitle>
      <CardDescription>固定里程碑与公开区域组合。</CardDescription>
      <CardAction>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="收藏发布计划"
          ><Star aria-hidden="true"
        /></Button>
      </CardAction>
    </CardHeader>
    <CardContent>正文区域使用默认插槽，可放置任意固定内容。</CardContent>
    <CardFooter class="justify-between gap-3">
      <Badge variant="secondary">已排期</Badge>
      <Button type="button" size="sm">查看计划</Button>
    </CardFooter>
  </Card>

  <div v-else-if="props.scenario === 'sizes-as-child'" class="grid w-full max-w-3xl gap-4 md:grid-cols-2">
    <Card>
      <CardHeader><CardTitle>default</CardTitle><CardDescription>默认间距与根 div。</CardDescription></CardHeader>
      <CardContent>标准卡片内容。</CardContent>
      <CardFooter>默认页脚</CardFooter>
    </Card>
    <Card as-child size="sm">
      <article>
        <CardHeader
          ><CardTitle>sm · article</CardTitle><CardDescription>紧凑间距与 asChild 根元素。</CardDescription></CardHeader
        >
        <CardContent>自定义语义元素保留全部卡片样式。</CardContent>
        <CardFooter>紧凑页脚</CardFooter>
      </article>
    </Card>
  </div>

  <Card v-else-if="props.scenario === 'playground'" as="section" :size="playgroundSize" class="w-full max-w-md">
    <CardHeader>
      <CardTitle>受控卡片</CardTitle>
      <CardDescription>尺寸和附加正文均由本地状态控制。</CardDescription>
      <CardAction>
        <Button
          type="button"
          variant="outline"
          size="xs"
          @click="playgroundSize = playgroundSize === 'default' ? 'sm' : 'default'"
        >
          {{ playgroundSize }}
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent>
      <p>固定正文。</p>
      <p v-if="detailsOpen" class="mt-2">附加正文：无网络请求、随机值或时间依赖。</p>
    </CardContent>
    <CardFooter>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        :aria-expanded="detailsOpen"
        @click="detailsOpen = !detailsOpen"
      >
        {{ detailsOpen ? "收起详情" : "展开详情" }}
      </Button>
    </CardFooter>
  </Card>
</template>
