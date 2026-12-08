import { defineReferenceEntry } from "../../types";
import Demo from "./IconBtnDemo.vue";
import source from "./IconBtnDemo.vue?raw";

export default defineReferenceEntry({
  summary: "基于 Button 的图标按钮，保留全部按钮变体与尺寸，并依赖调用方提供明确可访问名称。",
  demo: Demo,
  source,
  scenarios: [
    { id: "variants", title: "按钮变体", description: "default / outline / secondary / ghost / destructive / link。" },
    { id: "sizes", title: "按钮尺寸", description: "包含文字尺寸与四种 icon 尺寸。" },
    { id: "states", title: "禁用与自定义内容", description: "覆盖 disabled、title、asChild 与默认插槽。" },
    { id: "playground", title: "受控实验区", description: "循环切换 variant / size，并观察原生 click。" },
  ],
  api: [
    { name: "icon", kind: "prop", description: "可选 Vue 图标组件；默认插槽存在时被插槽替代。" },
    {
      name: "variant",
      kind: "prop",
      description: "default、outline、secondary、ghost、destructive、link，默认 ghost。",
    },
    { name: "size", kind: "prop", description: "default、xs、sm、lg、icon、icon-xs、icon-sm、icon-lg，默认 icon。" },
    { name: "disabled", kind: "prop", description: "禁用原生按钮。" },
    { name: "as", kind: "prop", description: "根元素或组件，默认 button；原生 button 自动使用 type=button。" },
    { name: "asChild", kind: "prop", description: "把按钮行为合并到默认插槽的子元素。" },
    { name: "title", kind: "prop", description: "原生提示文本；不能替代 aria-label。" },
    { name: "class", kind: "prop", description: "合并到 Button 根元素。" },
    { name: "default", kind: "slot", description: "自定义按钮内容，优先于 icon。" },
  ],
});
