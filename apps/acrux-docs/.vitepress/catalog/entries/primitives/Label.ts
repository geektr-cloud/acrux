import { defineReferenceEntry } from "../../types";
import Demo from "./LabelDemo.vue";
import source from "./LabelDemo.vue?raw";

export default defineReferenceEntry({
  summary: "把可见标签显式关联到表单控件，并支持 Reka 的元素替换能力。",
  demo: Demo,
  source,
  scenarios: [
    { id: "association", title: "标签关联与禁用", description: "for / id 一一对应，禁用控件保留可见标签。" },
    { id: "playground", title: "受控输入", description: "标签内容使用默认 slot，输入值由本地 model 控制。" },
  ],
  api: [
    { name: "for", kind: "prop", description: "关联控件的 id；其余 Label props 转发给 Reka Label。" },
    { name: "as / asChild", kind: "prop", description: "Reka Primitive 的元素与 asChild 组合能力。" },
    { name: "default", kind: "slot", description: "可见标签内容，可组合图标等公开组件。" },
    { name: "class", kind: "prop", description: "追加标签布局与样式类。" },
  ],
});
