import { defineReferenceEntry } from "../../types";
import Demo from "./VSeparatorDemo.vue";
import source from "./VSeparatorDemo.vue?raw";

export default defineReferenceEntry({
  summary: "把基础 Separator 固定为 span 垂直方向，在紧凑行内内容之间提供可调整高度的分隔线。",
  demo: Demo,
  source,
  scenarios: [
    { id: "inline", title: "行内分隔", description: "默认外边距与自适应父级高度。" },
    { id: "sizing", title: "高度与间距", description: "通过 class 覆盖高度和水平间距。" },
    { id: "semantics", title: "装饰与语义", description: "默认 decorative；通过转发 attr 暴露 separator 语义。" },
  ],
  api: [
    { name: "class", kind: "prop", description: "合并到 Separator，可控制高度与外边距。" },
    {
      name: "decorative",
      kind: "prop",
      description: "经 attrs 转发给 Separator，默认 true；false 时保留 separator 语义。",
    },
  ],
});
