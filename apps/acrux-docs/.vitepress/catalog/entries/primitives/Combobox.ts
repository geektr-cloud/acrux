import { defineReferenceEntry } from "../../types";
import Demo from "./ComboboxDemo.vue";
import source from "./ComboboxDemo.vue?raw";

export default defineReferenceEntry({
  summary: "可搜索组合框，组合 Anchor、Input、List、Viewport、Item、Empty 与 Cancel；示例使用单选。",
  demo: Demo,
  source,
  scenarios: [
    { id: "selection", title: "搜索与选择", description: "固定选项、选中标记、禁用项、取消按钮；列表默认关闭。" },
    { id: "empty-disabled", title: "空结果与禁用", description: "独立空列表及整组禁用状态；均通过按钮交互。" },
    { id: "playground", title: "受控实验区", description: "显式控制 open 与选中值，展示当前选择。" },
  ],
  api: [
    {
      name: "modelValue",
      kind: "model",
      description: "Reka ComboboxRoot 选中值，使用 v-model；示例为固定字符串集合。",
    },
    { name: "open", kind: "model", description: "Reka Root 列表开关，使用 v-model:open；所有示例初始关闭。" },
    { name: "disabled", kind: "prop", description: "Root 与 Item 的 Reka props 原样转发，分别控制整组和单项。" },
    {
      name: "Combobox* props / events",
      kind: "prop",
      description:
        "Anchor、Input、List、Viewport、Item、Empty、Cancel 的 Reka props / emits 按对应原语转发；List 默认 position=popper、align=center、sideOffset=4。",
    },
    {
      name: "default",
      kind: "slot",
      description: "Root 转发 scoped-slot props；Item、Empty 等默认插槽可放置自定义内容。",
    },
    {
      name: "resetModelValueOnClear / clearValue",
      kind: "prop",
      description: "Reka Root 清空策略原样转发；示例启用 resetModelValueOnClear，让 Cancel 清除选中值。",
    },
    {
      name: "update:modelValue / update:open",
      kind: "event",
      description: "Root emits 原样转发；Input、List、Item 的 Reka emits 也保持转发。",
    },
  ],
});
