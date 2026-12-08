import { defineReferenceEntry } from "../../types";
import Demo from "./SpinnerDemo.vue";
import source from "./SpinnerDemo.vue?raw";

export default defineReferenceEntry({
  summary: "带 role=status 的加载图标；示例始终搭配可见文本，并可用 class 调整尺寸与动画。",
  demo: Demo,
  source,
  scenarios: [
    { id: "inline", title: "行内加载状态", description: "默认尺寸与可见状态文本。" },
    { id: "sizes", title: "尺寸与按钮组合", description: "通过 class 调整 SVG 尺寸，并组合公开 Button。" },
    {
      id: "reduced-motion",
      title: "减少动态效果",
      description: "motion-reduce:animate-none 在用户偏好减少动态时停止旋转。",
    },
  ],
  api: [
    { name: "class", kind: "prop", description: "追加尺寸、颜色或 motion-reduce 等样式类。" },
    {
      name: "role / aria-label",
      kind: "prop",
      description: "组件内置 role=status 与 aria-label=加载中，无需另行补角色。",
    },
  ],
});
