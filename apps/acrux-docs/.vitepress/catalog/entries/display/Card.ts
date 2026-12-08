import { defineReferenceEntry } from "../../types";
import Demo from "./CardDemo.vue";
import source from "./CardDemo.vue?raw";

export default defineReferenceEntry({
  summary: "以 article 和紧凑基础卡片呈现内容；标题、描述、操作均可由 prop 或插槽提供。",
  demo: Demo,
  source,
  scenarios: [
    { id: "props", title: "标题与描述 props", description: "标题建立 article 的可访问名称，默认插槽承载正文。" },
    { id: "slots", title: "全部插槽", description: "title、description、actions 与 default 插槽均可独立组合。" },
    { id: "content", title: "无头部与长内容", description: "没有头部内容时省略 CardHeader，长文本保持在卡片内换行。" },
    { id: "playground", title: "本地 playground", description: "本地切换标题、描述和自定义 class。" },
  ],
  api: [
    { name: "title", kind: "prop", description: "可选标题；存在时用于 aria-labelledby。" },
    { name: "description", kind: "prop", description: "可选的弱化描述文本。" },
    { name: "class / attrs", kind: "prop", description: "class 合并到 article，其余 attrs 透传。" },
    { name: "default", kind: "slot", description: "CardContent 中的正文。" },
    { name: "title", kind: "slot", description: "自定义标题，覆盖 title prop。" },
    { name: "description", kind: "slot", description: "自定义描述，覆盖 description prop。" },
    { name: "actions", kind: "slot", description: "头部右侧、跨两行对齐的操作区。" },
  ],
});
