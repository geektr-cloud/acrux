import { defineReferenceEntry } from "../../types";
import Demo from "./SwitchDemo.vue";
import source from "./SwitchDemo.vue?raw";

export default defineReferenceEntry({
  summary: "Reka 开关的紧凑样式封装，支持布尔 model、两种尺寸、禁用与自定义 Thumb。",
  demo: Demo,
  source,
  scenarios: [
    { id: "states", title: "选中与禁用", description: "未选、已选及两种禁用状态均有显式关联标签。" },
    { id: "sizes", title: "尺寸与 Thumb slot", description: "default / sm，并根据 checked 渲染不同图标。" },
    { id: "playground", title: "受控开关", description: "v-model 与外部按钮共享同一布尔状态。" },
  ],
  api: [
    {
      name: "modelValue (v-model)",
      kind: "model",
      description: "受控值；默认布尔，也支持 Reka trueValue / falseValue。非受控使用 defaultValue。",
    },
    { name: "update:modelValue", kind: "event", description: "Reka Root 在值变化时触发。" },
    { name: "size", kind: "prop", description: "default / sm，默认 default。" },
    { name: "disabled / name / required", kind: "prop", description: "禁用与表单字段等 Reka Root props 原样转发。" },
    { name: "thumb", kind: "slot", description: "自定义 Thumb 内容，作用域包含 checked 与 modelValue。" },
  ],
});
