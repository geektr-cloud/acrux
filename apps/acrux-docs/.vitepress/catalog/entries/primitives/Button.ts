import { defineReferenceEntry } from "../../types";
import Demo from "./ButtonDemo.vue";
import source from "./ButtonDemo.vue?raw";

export default defineReferenceEntry({
  summary: "基础按钮，覆盖六种变体、八种尺寸、禁用状态与多态渲染。",
  demo: Demo,
  source,
  scenarios: [
    { id: "variants", title: "全部变体", description: "六种 variant。" },
    { id: "sizes", title: "全部尺寸", description: "四种文字尺寸与四种图标尺寸。" },
    { id: "states", title: "禁用与 asChild", description: "原生 disabled 及 Reka Primitive 多态。" },
    { id: "playground", title: "受控实验区", description: "独立控制 variant、size 与 disabled，并记录激活次数。" },
  ],
  api: [
    {
      name: "variant",
      kind: "prop",
      description: "default、outline、secondary、ghost、destructive、link，默认 default。",
    },
    { name: "size", kind: "prop", description: "default、xs、sm、lg、icon、icon-xs、icon-sm、icon-lg，默认 default。" },
    {
      name: "as / asChild",
      kind: "prop",
      description: "Reka PrimitiveProps 原样转发；as 默认 button，asChild 合并到唯一子元素。",
    },
    { name: "default", kind: "slot", description: "默认插槽放置文字或图标；图标按钮仍需可访问名称。" },
    { name: "disabled", kind: "prop", description: "原生按钮属性随 attrs 透传；disabled 会移除交互能力。" },
    { name: "click", kind: "event", description: "原生 click 事件随 attrs 透传；asChild 时合并到子元素。" },
  ],
});
