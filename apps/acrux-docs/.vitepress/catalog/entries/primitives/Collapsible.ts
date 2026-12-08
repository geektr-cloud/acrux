import { defineReferenceEntry } from "../../types";
import Demo from "./CollapsibleDemo.vue";
import source from "./CollapsibleDemo.vue?raw";

export default defineReferenceEntry({
  summary: "Reka 折叠原语，受控 open、默认关闭，支持 scoped slot、禁用与 asChild 触发器。",
  demo: Demo,
  source,
  scenarios: [
    { id: "controlled", title: "受控折叠", description: "v-model:open 与 Root scoped slot；初始关闭。" },
    { id: "disabled", title: "禁用状态", description: "禁用 Root 与 Trigger；内容保持关闭。" },
    { id: "playground", title: "受控实验区", description: "通过按钮展开、收起和重置固定内容。" },
  ],
  api: [
    {
      name: "open / defaultOpen",
      kind: "model",
      description: "转发 Reka CollapsibleRoot；受控模式使用 v-model:open，示例均默认关闭。",
    },
    {
      name: "disabled",
      kind: "prop",
      description: "Reka Root disabled 原样转发；Trigger 读取 Root 并同步原生 disabled 与 data-disabled。",
    },
    { name: "update:open", kind: "event", description: "Reka Root emits 原样转发，由 v-model:open 消费。" },
    {
      name: "default",
      kind: "slot",
      description: "Root 转发 open 等 scoped-slot props；Trigger 与 Content 提供默认内容插槽。",
    },
    {
      name: "as / asChild",
      kind: "prop",
      description: "Reka Trigger / Content Primitive props 原样转发；示例用 Trigger as-child 包装 Button。",
    },
  ],
});
