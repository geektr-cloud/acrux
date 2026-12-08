import { defineReferenceEntry } from "../../types";
import Demo from "./DataItemDemo.vue";
import source from "./DataItemDemo.vue?raw";

export default defineReferenceEntry({
  summary: "在定义列表中渲染固定宽度 dt 与可收缩 dd；标签可来自 prop 或具名插槽。",
  demo: Demo,
  source,
  scenarios: [
    { id: "label", title: "标签来源", description: "对比 label prop、label 插槽和默认空标签。" },
    { id: "content", title: "值插槽", description: "默认插槽支持空内容、富文本与长文本。" },
    { id: "playground", title: "本地 playground", description: "本地切换 label prop 的长短与值内容。" },
  ],
  api: [
    { name: "label", kind: "prop", description: "dt 的文本标签，默认空串；label 插槽优先。" },
    { name: "default", kind: "slot", description: "dd 中的值内容。" },
    { name: "label", kind: "slot", description: "自定义 dt 内容，覆盖 label prop。" },
    { name: "class / attrs", kind: "prop", description: "class 合并到条目 div，其余 attrs 透传。" },
  ],
});
