import { defineReferenceEntry } from "../../types";
import Demo from "./ChoiceGroupDemo.vue";
import source from "./ChoiceGroupDemo.vue?raw";

export default defineReferenceEntry({
  summary: "通过 provide/inject 协调 ChoiceItem，以原生 radio 或 checkbox 管理单选、多选与组禁用。",
  demo: Demo,
  source,
  scenarios: [
    { id: "single", title: "无边框单选", description: "string | null model 对应互斥 radio；选中项不显示多选对勾。" },
    {
      id: "single-framed",
      title: "带背景框单选",
      description: "framed 独立开启背景框，不改变 radio 语义或无对勾规则。",
    },
    {
      id: "multiple",
      title: "带背景框多选",
      description: "multiple 使用 string[] 与 checkbox，选中项显示右上角对勾。",
    },
    { id: "group-disabled", title: "组禁用", description: "disabled 同时禁用组内所有原生输入。" },
  ],
  api: [
    { name: "modelValue", kind: "model", description: "必填 v-model；单选为 string | null，多选为 string[]。" },
    { name: "name", kind: "prop", description: "必填的原生输入组名；同页不同组应使用不同名称。" },
    { name: "multiple", kind: "prop", description: "是否多选，默认 false，并决定子项使用 checkbox 或 radio。" },
    { name: "framed", kind: "prop", description: "是否显示 6px 内边距的背景框，默认 false，与单选/多选无关。" },
    { name: "disabled", kind: "prop", description: "禁用整个组，默认 false。" },
    { name: "class", kind: "prop", description: "合并到 choice-group 根元素。" },
    { name: "update:modelValue", kind: "event", description: "选择变化时提交新值；单选取消选中不会清空原值。" },
    { name: "default", kind: "slot", description: "放置 ChoiceItem；组上下文仅提供给组内子项。" },
  ],
});
