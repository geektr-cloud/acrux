import { defineReferenceEntry } from "../../types";
import Demo from "./EmptyValueDemo.vue";
import source from "./EmptyValueDemo.vue?raw";

export default defineReferenceEntry({
  summary: "以不可选择、不可误操作的空值占位符区分“没有值”，默认显示 em dash，也支持自定义内容。",
  demo: Demo,
  source,
  scenarios: [
    { id: "default", title: "默认空值", description: "默认 em dash、muted 颜色、禁止选择与 not-allowed 光标。" },
    { id: "slot", title: "自定义占位", description: "通过默认插槽替换 em dash，并保留空值行为。" },
    { id: "context", title: "值与空值对比", description: "在行内字段中对比正常文本和 EmptyValue。" },
  ],
  api: [
    { name: "class", kind: "prop", description: "合并到外层 span。" },
    { name: "default", kind: "slot", description: "自定义空值占位内容，默认 —。" },
  ],
});
