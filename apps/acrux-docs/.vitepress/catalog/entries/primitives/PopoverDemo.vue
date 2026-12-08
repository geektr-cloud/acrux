<script setup lang="ts">
import { ref } from "vue";
import { CircleHelp, ExternalLink } from "@lucide/vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@geektr.cloud/acrux-ui/ui/popover";

const props = defineProps<{ scenario: string }>();
const controlledOpen = ref(false);
</script>

<template>
  <Popover v-if="props.scenario === 'composition'">
    <PopoverAnchor as-child>
      <div class="inline-flex">
        <PopoverTrigger as-child>
          <Button type="button" variant="outline" size="sm"><CircleHelp aria-hidden="true" />查看发布说明</Button>
        </PopoverTrigger>
      </div>
    </PopoverAnchor>
    <PopoverContent side="bottom" align="start" :side-offset="8">
      <PopoverHeader>
        <PopoverTitle>固定版本说明</PopoverTitle>
        <PopoverDescription>此弹出层默认关闭，点击触发按钮或按 Enter 打开，按 Escape 关闭。</PopoverDescription>
      </PopoverHeader>
      <div class="flex items-center gap-2 text-xs">
        <ExternalLink aria-hidden="true" />固定附加内容，不执行外部操作。
      </div>
    </PopoverContent>
  </Popover>
  <Popover v-else-if="props.scenario === 'playground'" v-model:open="controlledOpen" v-slot="{ open, close }">
    <div class="flex flex-wrap items-center gap-2">
      <PopoverTrigger as-child>
        <Button type="button" size="sm">受控弹出层</Button>
      </PopoverTrigger>
      <Button type="button" variant="outline" size="sm" @click="controlledOpen = !controlledOpen">外部切换</Button>
      <span class="text-muted-foreground text-xs">当前：{{ open ? "已打开" : "已关闭" }}</span>
    </div>
    <PopoverContent side="right" align="start" :side-offset="12">
      <PopoverHeader>
        <PopoverTitle>受控内容</PopoverTitle>
        <PopoverDescription>Root slot 暴露 open 与 close，按钮和 Trigger 共享同一状态。</PopoverDescription>
      </PopoverHeader>
      <Button type="button" variant="secondary" size="sm" class="self-start" @click="close">关闭</Button>
    </PopoverContent>
  </Popover>
</template>
