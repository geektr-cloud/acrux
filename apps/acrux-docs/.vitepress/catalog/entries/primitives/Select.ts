import { defineReferenceEntry } from "../../types";
import Demo from "./SelectDemo.vue";
import source from "./SelectDemo.vue?raw";

export default defineReferenceEntry({
  summary: "Reka 下拉选择的样式组合，覆盖占位、分组、禁用项、滚动与受控值。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "composition",
      title: "分组与自定义选中图标",
      description: "SelectGroup、Label、Separator 与 indicator-icon slot 的组合。",
    },
    { id: "sizes", title: "Trigger 尺寸", description: "default 与 sm；两个 Select 均默认关闭。" },
    { id: "states", title: "占位与禁用", description: "空值 placeholder、Root 禁用和单个禁用选项。" },
    { id: "scroll", title: "长列表滚动", description: "固定选项与受限高度，Content 自动渲染上下滚动按钮。" },
    { id: "playground", title: "受控值与打开状态", description: "v-model、v-model:open 与外部固定操作。" },
  ],
  api: [
    {
      name: "modelValue (v-model)",
      kind: "model",
      description: "Reka Root 的受控选中值；非受控场景使用 defaultValue。",
    },
    { name: "open (v-model:open)", kind: "model", description: "Reka Root 的受控打开状态；默认关闭。" },
    { name: "disabled", kind: "prop", description: "Root 禁用整个选择器；SelectItem 的同名 prop 只禁用对应选项。" },
    { name: "size", kind: "prop", description: "SelectTrigger 自有尺寸：default / sm，默认 default。" },
    { name: "placeholder", kind: "prop", description: "SelectValue 在无选中值时显示的文本。" },
    {
      name: "position / side / align",
      kind: "prop",
      description: "SelectContent 转发的 Reka 定位 props；position 默认 item-aligned。",
    },
    { name: "indicator-icon", kind: "slot", description: "SelectItem 的选中指示器图标 slot。" },
    {
      name: "default",
      kind: "slot",
      description: "各组合区域的默认 slot；Item 内部使用 SelectItemText，Content 内置两个 ScrollButton。",
    },
    {
      name: "Reka props / emits",
      kind: "prop",
      description: "Root、Content、Item、Value 等按各自 Reka 接口转发，不另造配置层。",
    },
  ],
});
