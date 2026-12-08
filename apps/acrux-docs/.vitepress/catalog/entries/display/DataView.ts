import { defineReferenceEntry } from "../../types";
import Demo from "./DataViewDemo.vue";
import source from "./DataViewDemo.vue?raw";

export default defineReferenceEntry({
  summary: "用 dl 与分隔线组织定义列表；内容完全由默认插槽中的 DataItem 或其他条目组成。",
  demo: Demo,
  source,
  scenarios: [
    { id: "items", title: "基础列表", description: "默认插槽放置带标签和值的 DataItem。" },
    { id: "slots", title: "自定义条目", description: "默认插槽可组合 DataItem 的具名标签和富文本值。" },
    { id: "content", title: "空值与长文本", description: "DataView 不替条目补空值；长内容由调用方控制换行。" },
    { id: "playground", title: "本地 playground", description: "通过透传 class 切换列表宽度，不访问外部状态。" },
  ],
  api: [
    { name: "default", kind: "slot", description: "定义列表条目，通常为一组 DataItem。" },
    { name: "class / attrs", kind: "prop", description: "class 合并到 dl，其余 attrs 透传到 dl。" },
  ],
});
