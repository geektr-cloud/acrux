import { defineReferenceEntry } from "../../types";
import Demo from "./ChoiceItemDemo.vue";
import source from "./ChoiceItemDemo.vue?raw";

export default defineReferenceEntry({
  summary: "ChoiceGroup 内的原生选择项，提供标签、说明、非颜色选中指示及可定制 scoped slot。",
  demo: Demo,
  source,
  scenarios: [
    { id: "states", title: "选中与未选中", description: "选中项显示勾选图标，同时使用边框与背景强调。" },
    { id: "item-disabled", title: "项禁用", description: "disabled 只禁用当前项，不影响同组其他项。" },
    { id: "custom-slot", title: "自定义 scoped slot", description: "默认插槽暴露 selected、disabled 与 multiple。" },
  ],
  api: [
    { name: "value", kind: "prop", description: "必填的字符串值，由父 ChoiceGroup 写入选中 model。" },
    { name: "label", kind: "prop", description: "默认插槽中的选项标签。" },
    { name: "description", kind: "prop", description: "默认插槽中附加在标签后的说明。" },
    { name: "disabled", kind: "prop", description: "独立禁用当前项；父组禁用时也会禁用，默认 false。" },
    { name: "class", kind: "prop", description: "合并到作为 label 渲染的 Badge。" },
    {
      name: "default",
      kind: "slot",
      description: "自定义内容；slot props 为 selected、disabled、multiple 三个布尔值。",
    },
  ],
});
