import { defineReferenceEntry } from "../../types";
import Demo from "./BadgeDemo.vue";
import source from "./BadgeDemo.vue?raw";

export default defineReferenceEntry({
  summary: "紧凑标签，提供六种语义变体、图标布局与 Reka Primitive 多态能力。",
  demo: Demo,
  source,
  scenarios: [
    { id: "variants", title: "全部变体", description: "default / secondary / destructive / outline / ghost / link。" },
    { id: "icons-as-child", title: "图标与 asChild", description: "前后图标及自定义子元素。" },
    { id: "playground", title: "受控实验区", description: "循环切换变体并切换多态渲染。" },
  ],
  api: [
    {
      name: "variant",
      kind: "prop",
      description: "default、secondary、destructive、outline、ghost、link，默认 default。",
    },
    {
      name: "as / asChild",
      kind: "prop",
      description: "Reka PrimitiveProps 原样转发；asChild 将样式与行为合并到唯一子元素。",
    },
    {
      name: "default",
      kind: "slot",
      description: "默认插槽支持文本、图标与自定义标记；data-icon 可声明 inline-start / inline-end。",
    },
  ],
});
