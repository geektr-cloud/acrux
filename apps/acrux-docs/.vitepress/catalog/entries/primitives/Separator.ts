import { defineReferenceEntry } from "../../types";
import Demo from "./SeparatorDemo.vue";
import source from "./SeparatorDemo.vue?raw";

export default defineReferenceEntry({
  summary: "水平或垂直分隔内容；默认装饰性，也可暴露为语义 separator。",
  demo: Demo,
  source,
  scenarios: [
    { id: "orientations", title: "水平与垂直", description: "horizontal 占满可用宽度，vertical 随父容器拉伸。" },
    { id: "semantics", title: "装饰与语义", description: "对比 decorative=true 与 false。" },
    { id: "playground", title: "方向切换", description: "通过本地状态控制 Reka orientation prop。" },
  ],
  api: [
    { name: "orientation", kind: "prop", description: "horizontal / vertical，默认 horizontal。" },
    { name: "decorative", kind: "prop", description: "默认 true；设为 false 时保留 Reka 的 separator 语义。" },
    { name: "as / asChild", kind: "prop", description: "Reka Separator 的元素与组合 props 原样转发。" },
    { name: "class", kind: "prop", description: "追加尺寸或样式类。" },
  ],
});
