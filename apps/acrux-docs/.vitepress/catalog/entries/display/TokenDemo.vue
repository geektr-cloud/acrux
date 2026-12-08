<script setup lang="ts">
import { ref, useId } from "vue";
import { Token } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Switch } from "@geektr.cloud/acrux-ui/ui/switch";

const props = defineProps<{ scenario: string }>();
const token = "sk_live_0123456789abcdefghijklmnopqrstuvwxyz";
const variants = ["raw", "default", "secondary", "destructive", "outline", "ghost", "link"] as const;
const delay = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
const pendingRotate = () => new Promise<void>(() => {});
const failingRotate = async () => {
  await delay(20);
  throw new Error("模拟轮换服务拒绝请求");
};

const playgroundToken = ref(token);
const playgroundCopy = ref(true);
const playgroundFail = ref(false);
const playgroundPrefix = ref(0);
const playgroundSuffix = ref(4);
const rotationIndex = ref(0);
const copySwitchId = useId();
const failSwitchId = useId();
const rotatedTokens = [
  "sk_live_fixedrotation000000000000000001",
  "sk_live_fixedrotation000000000000000002",
  "sk_live_fixedrotation000000000000000003",
];

const cyclePrefix = () => {
  playgroundPrefix.value = playgroundPrefix.value === 0 ? 4 : 0;
};
const cycleSuffix = () => {
  playgroundSuffix.value = playgroundSuffix.value === 4 ? 8 : 4;
};
const rotatePlayground = async () => {
  await delay(40);
  if (playgroundFail.value) throw new Error("实验区模拟轮换失败");
  const next = rotatedTokens[rotationIndex.value % rotatedTokens.length] ?? token;
  rotationIndex.value += 1;
  playgroundToken.value = next;
};
</script>

<template>
  <Token v-if="props.scenario === 'empty'" value="" />
  <div v-else-if="props.scenario === 'short'" class="flex items-center gap-3">
    <Token value="abc123" :prefix="4" :suffix="4" />
    <span class="text-muted-foreground text-xs">原值长度 6 ≤ prefix 4 + suffix 4</span>
  </div>
  <Token v-else-if="props.scenario === 'normal'" :value="token" :prefix="4" :suffix="4" />
  <div v-else-if="props.scenario === 'variants'" class="flex flex-wrap items-center gap-2">
    <Token v-for="variant in variants" :key="variant" :value="token" :variant="variant" :prefix="4" :suffix="4" />
  </div>
  <div v-else-if="props.scenario === 'copy'" class="grid justify-items-start gap-3">
    <Token :value="token" copy />
    <Token :value="token" :copy="false" />
  </div>
  <div v-else-if="props.scenario === 'rotating'" class="grid justify-items-start gap-2">
    <Token :value="token" :on-rotate="pendingRotate" rotating-label="正在执行固定轮换" />
    <span class="text-muted-foreground text-xs">点击轮换按钮进入持续进行中状态。</span>
  </div>
  <div v-else-if="props.scenario === 'rotate-error'" class="grid justify-items-start gap-2">
    <Token :value="token" :on-rotate="failingRotate" rotate-error-text="示例轮换失败" retry-label="重试示例轮换" />
    <span class="text-muted-foreground text-xs">每次点击都会得到同一个确定错误。</span>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="grid justify-items-start gap-3">
    <Token
      :value="playgroundToken"
      :copy="playgroundCopy"
      :prefix="playgroundPrefix"
      :suffix="playgroundSuffix"
      :on-rotate="rotatePlayground"
    />
    <div class="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" @click="cyclePrefix"> prefix={{ playgroundPrefix }} </Button>
      <Button type="button" variant="outline" size="sm" @click="cycleSuffix"> suffix={{ playgroundSuffix }} </Button>
      <span class="flex items-center gap-1.5 text-xs">
        <Switch :id="copySwitchId" v-model="playgroundCopy" />
        <label :for="copySwitchId">允许复制</label>
      </span>
      <span class="flex items-center gap-1.5 text-xs">
        <Switch :id="failSwitchId" v-model="playgroundFail" />
        <label :for="failSwitchId">轮换失败</label>
      </span>
    </div>
  </div>
</template>
