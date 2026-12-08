import { defineReferenceEntry } from "../../types";
import Demo from "./InputGroupDemo.vue";
import source from "./InputGroupDemo.vue?raw";

export default defineReferenceEntry({
  summary: "将输入或多行文本与四种 addon 对齐、文本及四种内嵌按钮尺寸组合。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "addons",
      title: "Addon 对齐",
      description: "inline-start / inline-end / block-start / block-end，并覆盖 InputGroupText。",
    },
    { id: "buttons", title: "内嵌按钮尺寸", description: "xs / sm / icon-xs / icon-sm。" },
    { id: "button-variants", title: "内嵌按钮变体", description: "复用 Button 的六种 variant。" },
    { id: "states", title: "多行与状态", description: "InputGroupTextarea、禁用、错误和清空操作。" },
    { id: "playground", title: "受控实验区", description: "控制输入值、disabled、错误及按钮动作。" },
  ],
  api: [
    {
      name: "InputGroupAddon.align",
      kind: "prop",
      description:
        "inline-start、inline-end、block-start、block-end，默认 inline-start；点击非按钮区域会聚焦组内 input。",
    },
    { name: "InputGroupButton.size", kind: "prop", description: "xs、sm、icon-xs、icon-sm，默认 xs。" },
    {
      name: "InputGroupButton.variant",
      kind: "prop",
      description: "复用 Button 的全部 variant，默认 ghost；组件显式设置 type=button。",
    },
    {
      name: "InputGroupInput / InputGroupTextarea",
      kind: "model",
      description: "复用 Input / Textarea 的 v-model；id、name、disabled、aria-* 等原生 attrs 透传。",
    },
    {
      name: "default",
      kind: "slot",
      description: "Group、Addon、Button、Text 均提供默认插槽；Textarea 使用原生多行输入能力。",
    },
  ],
});
