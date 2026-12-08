import { defineReferenceEntry } from "../../types";
import Demo from "./PopoverDemo.vue";
import source from "./PopoverDemo.vue?raw";

export default defineReferenceEntry({
  summary: "由 Trigger 打开、可显式锚定的非模态弹出层，提供结构化标题与描述区域。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "composition",
      title: "锚点与结构化内容",
      description: "组合 Anchor、Trigger、Content、Header、Title 与 Description，初始关闭。",
    },
    { id: "playground", title: "受控打开状态", description: "通过 v-model:open、Root 作用域 slot 与按钮共同控制。" },
  ],
  api: [
    { name: "open (v-model:open)", kind: "model", description: "受控打开状态；非受控场景可使用 Reka defaultOpen。" },
    { name: "update:open", kind: "event", description: "Reka Root 在打开状态变化时触发。" },
    {
      name: "default",
      kind: "slot",
      description: "Root slot 提供 open 与 close；其余公开子组件使用默认 slot 组合内容。",
    },
    {
      name: "side / align / sideOffset",
      kind: "prop",
      description: "Content 的 Reka 定位 props，默认 align=center、sideOffset=4。",
    },
    { name: "modal / unmountOnHide", kind: "prop", description: "Root 的 Reka 模态与关闭卸载策略。" },
    { name: "as / asChild", kind: "prop", description: "Anchor、Trigger 等 Reka 子组件按各自 props 转发。" },
  ],
});
