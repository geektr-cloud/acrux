<script setup lang="ts">
import { ref, useId } from "vue";
import { PenLine } from "@lucide/vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Input } from "@geektr.cloud/acrux-ui/ui/input";
import { Label } from "@geektr.cloud/acrux-ui/ui/label";

const props = defineProps<{ scenario: string }>();
const inputId = useId();
const disabledInputId = useId();
const playgroundInputId = useId();
const name = ref("Acrux");
const playgroundValue = ref("可编辑标签");
</script>

<template>
  <div v-if="props.scenario === 'association'" class="grid gap-5 sm:grid-cols-2">
    <div class="grid gap-2">
      <Label :for="inputId">显示名称</Label>
      <Input :id="inputId" v-model="name" name="display-name" autocomplete="off" />
    </div>
    <div class="grid gap-2">
      <Label :for="disabledInputId">归档名称</Label>
      <Input :id="disabledInputId" model-value="不可编辑" name="archived-name" disabled />
    </div>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="grid max-w-sm gap-2">
    <Label :for="playgroundInputId"><PenLine class="size-3.5" aria-hidden="true" />自定义标签</Label>
    <Input :id="playgroundInputId" v-model="playgroundValue" name="custom-label" autocomplete="off" :maxlength="24" />
    <div class="flex items-center justify-between gap-3">
      <span class="text-muted-foreground text-xs">{{ playgroundValue.length }} / 24 字符</span>
      <Button type="button" variant="outline" size="sm" @click="playgroundValue = '可编辑标签'">恢复示例</Button>
    </div>
  </div>
</template>
