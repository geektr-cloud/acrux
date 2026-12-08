import { defineReferenceEntry } from "../../types";
import Demo from "./SkeletonDemo.vue";
import source from "./SkeletonDemo.vue?raw";

export default defineReferenceEntry({
  summary: "以固定尺寸色块表达加载布局，可通过 class 组合头像、标题与正文占位。",
  demo: Demo,
  source,
  scenarios: [
    { id: "shapes", title: "静态尺寸与形状", description: "固定宽高，不根据内容或时间变化。" },
    { id: "composition", title: "文章卡片占位", description: "仅使用公开 class prop 组合布局。" },
    { id: "reduced-motion", title: "减少动态效果", description: "通过 motion-reduce:animate-none 覆盖默认脉冲动画。" },
  ],
  api: [
    { name: "class", kind: "prop", description: "设置确定尺寸、形状与动画覆盖；组件自身无内容 slot。" },
    { name: "aria-hidden", kind: "prop", description: "作为原生属性落到根元素；纯视觉占位应从辅助技术隐藏。" },
  ],
});
