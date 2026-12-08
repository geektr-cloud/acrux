<script setup lang="ts">
import { ref } from "vue";
import { Stepper, createStepperState } from "@geektr.cloud/acrux-ui/actions";
import type { StepperItem, StepperState } from "@geektr.cloud/acrux-ui/actions";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();

const stateItems: StepperItem[] = [
  { id: "prepare", title: "准备输入", summary: "completed：可返回" },
  { id: "sign", title: "确认内容", summary: "current：唯一展开" },
  { id: "submit", title: "提交结果", summary: "available：已解锁" },
  { id: "review", title: "等待复核", summary: "upcoming：尚未解锁" },
  { id: "archive", title: "归档", summary: "disabled：调用方禁用", disabled: true },
];
const stateModel = ref<StepperState>({ current: "sign", furthest: "submit" });

const workflowItems: StepperItem[] = [
  { id: "prepare", title: "第一步：准备", summary: "固定输入已就绪" },
  { id: "confirm", title: "第二步：确认", summary: "可以返回第一步" },
  { id: "finish", title: "第三步：完成", summary: "furthest 不会因返回降低" },
];
const workflowModel = ref(createStepperState("prepare"));
const resetWorkflow = () => {
  workflowModel.value = createStepperState("prepare");
};

const focusModel = ref(createStepperState("first"));
const focusItems: StepperItem[] = [
  { id: "first", title: "焦点起点", summary: "h2 可接收程序化焦点" },
  { id: "second", title: "焦点目标", summary: "current 改变后聚焦此标题" },
];
const moveFocus = () => {
  focusModel.value =
    focusModel.value.current === "first" ? { current: "second", furthest: "second" } : createStepperState("first");
};
</script>

<template>
  <div v-if="props.scenario === 'states'" class="grid gap-3">
    <Stepper v-model="stateModel" :items="stateItems">
      <template #default="{ item }">
        <p class="text-xs">当前 panel：{{ item.title }}。其他步骤的 panel 不挂载。</p>
      </template>
    </Stepper>
    <p class="text-xs text-muted-foreground">检查每项 data-state；disabled 与未来步骤的原生 button 均禁用。</p>
  </div>

  <div v-else-if="props.scenario === 'workflow'" class="grid gap-3">
    <Stepper v-model="workflowModel" :items="workflowItems">
      <template #default="{ item, continue: advance }">
        <div class="grid justify-start gap-3">
          <p class="text-xs">slot item={{ item.id }}；continue 仅在紧邻下一步未禁用时前进。</p>
          <Button v-if="item.id !== 'finish'" type="button" size="sm" @click="advance">slot continue</Button>
          <Button v-else type="button" variant="outline" size="sm" @click="resetWorkflow">重建为 prepare</Button>
        </div>
      </template>
    </Stepper>
    <p role="status" class="text-xs text-muted-foreground">
      current={{ workflowModel.current }}，furthest={{ workflowModel.furthest }}；点击已解锁标题返回。
    </p>
  </div>

  <div v-else class="grid justify-start gap-3">
    <Stepper v-model="focusModel" :items="focusItems">
      <template #default="{ item, continue: advance }">
        <div class="grid justify-start gap-3">
          <p class="text-xs">当前 {{ item.id }}；current 变化后，对应 h2 在 nextTick 接收焦点。</p>
          <Button v-if="item.id === 'first'" type="button" size="sm" @click="advance">continue 并聚焦下一标题</Button>
        </div>
      </template>
    </Stepper>
    <Button type="button" variant="outline" size="sm" @click="moveFocus">
      {{ focusModel.current === "first" ? "直接解锁并聚焦第二项" : "重建状态并聚焦第一项" }}
    </Button>
  </div>
</template>
