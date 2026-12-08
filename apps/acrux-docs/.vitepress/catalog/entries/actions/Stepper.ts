import { defineReferenceEntry } from "../../types";
import Demo from "./StepperDemo.vue";
import source from "./StepperDemo.vue?raw";

export default defineReferenceEntry({
  summary: "单面板多步流程：current 与 furthest 分离，已解锁步骤可返回，未来或禁用步骤不可打开，切换后聚焦步骤标题。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "states",
      title: "四种状态与 disabled",
      description: "同一 fixture 展示 completed、current、available、upcoming；disabled 项不可聚焦打开。",
    },
    {
      id: "workflow",
      title: "slot continue 与返回",
      description:
        "createStepperState 初始化；默认 slot 的 continue 解锁下一步，点击已解锁标题可返回且不降低 furthest。",
    },
    {
      id: "focus",
      title: "标题焦点与状态重建",
      description: "前进、返回或重建后 current 改变，组件在 nextTick 聚焦对应 h2；重建会撤销后续解锁。",
    },
  ],
  api: [
    {
      name: "items",
      kind: "prop",
      description: "有序 StepperItem[]：{ id, title, summary?, disabled? }；disabled 由调用方控制。",
    },
    {
      name: "v-model",
      kind: "model",
      description: "必填 StepperState { current, furthest }；分别是唯一展开项与最远已解锁项。",
    },
    {
      name: "default",
      kind: "slot",
      description:
        "作用域为 { item, continue }；只挂载当前 panel。continue 仅在紧邻下一步未禁用时前进，不跳过禁用步骤。",
    },
    {
      name: "createStepperState(initialStep)",
      kind: "function",
      description: "返回 current 与 furthest 均为 initialStep 的新状态；输入失效时由调用方重建。",
    },
    { name: "class", kind: "prop", description: "合并到 Stepper 样式根；其余 attrs 同样落到该根。" },
  ],
});
