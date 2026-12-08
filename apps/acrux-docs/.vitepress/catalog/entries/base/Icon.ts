import { defineReferenceEntry } from "../../types";
import Demo from "./IconDemo.vue";
import source from "./IconDemo.vue?raw";

export default defineReferenceEntry({
  summary: "把 lucide 组件渲染为统一尺寸的 SVG；默认装饰，提供可访问名称后成为语义图片。",
  demo: Demo,
  source,
  scenarios: [
    { id: "sizes", title: "四种尺寸", description: "xs / sm / md / lg。" },
    { id: "semantics", title: "装饰与语义图标", description: "对比 aria-hidden 与 aria-label。" },
    { id: "playground", title: "受控实验区", description: "通过公开 size prop 循环切换。" },
  ],
  api: [
    { name: "icon", kind: "prop", description: "必填的 lucide/Vue 图标组件。" },
    { name: "size", kind: "prop", description: "xs、sm、md、lg，默认 sm。" },
    {
      name: "aria-label / aria-labelledby",
      kind: "attr",
      description: "透传 attrs，而非声明 props；提供后暴露语义图片，否则 aria-hidden。",
    },
  ],
});
