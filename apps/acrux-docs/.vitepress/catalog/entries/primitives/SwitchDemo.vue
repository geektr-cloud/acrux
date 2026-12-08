<script setup lang="ts">
import { ref, useId } from "vue";
import { Check, X } from "@lucide/vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Label } from "@geektr.cloud/acrux-ui/ui/label";
import { Switch } from "@geektr.cloud/acrux-ui/ui/switch";

const props = defineProps<{ scenario: string }>();
const stateIds = {
  off: useId(),
  on: useId(),
  disabledOff: useId(),
  disabledOn: useId(),
};
const defaultSizeId = useId();
const smallSizeId = useId();
const customThumbId = useId();
const playgroundId = useId();
const playgroundChecked = ref(true);
</script>

<template>
  <div v-if="props.scenario === 'states'" class="grid gap-4 sm:grid-cols-2">
    <div class="flex items-center gap-2"><Switch :id="stateIds.off" /><Label :for="stateIds.off">未选中</Label></div>
    <div class="flex items-center gap-2">
      <Switch :id="stateIds.on" :default-value="true" /><Label :for="stateIds.on">已选中</Label>
    </div>
    <div class="flex items-center gap-2">
      <Switch :id="stateIds.disabledOff" disabled /><Label :for="stateIds.disabledOff">禁用且未选</Label>
    </div>
    <div class="flex items-center gap-2">
      <Switch :id="stateIds.disabledOn" :default-value="true" disabled /><Label :for="stateIds.disabledOn"
        >禁用且已选</Label
      >
    </div>
  </div>
  <div v-else-if="props.scenario === 'sizes'" class="grid gap-4">
    <div class="flex items-center gap-2">
      <Switch :id="defaultSizeId" :default-value="true" /><Label :for="defaultSizeId">默认尺寸</Label>
    </div>
    <div class="flex items-center gap-2">
      <Switch :id="smallSizeId" size="sm" :default-value="true" /><Label :for="smallSizeId">紧凑尺寸</Label>
    </div>
    <div class="flex items-center gap-2">
      <Switch :id="customThumbId" :default-value="true">
        <template #thumb="{ checked }">
          <Check v-if="checked" class="size-3" aria-hidden="true" />
          <X v-else class="size-3" aria-hidden="true" />
        </template>
      </Switch>
      <Label :for="customThumbId">自定义 Thumb 图标</Label>
    </div>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="grid max-w-md gap-3">
    <div class="flex items-center gap-2">
      <Switch :id="playgroundId" v-model="playgroundChecked" />
      <Label :for="playgroundId">接收更新通知</Label>
    </div>
    <p class="text-muted-foreground text-xs">当前状态：{{ playgroundChecked ? "开启" : "关闭" }}</p>
    <div class="flex gap-2">
      <Button type="button" variant="outline" size="sm" @click="playgroundChecked = true">设为开启</Button>
      <Button type="button" variant="outline" size="sm" @click="playgroundChecked = false">设为关闭</Button>
    </div>
  </div>
</template>
