import { defineReferenceEntry } from "../../types";
import Demo from "./InputDemo.vue";
import source from "./InputDemo.vue?raw";

export default defineReferenceEntry({
  summary: "原生 input 样式封装，支持受控值、原生类型、占位、禁用与无效状态。",
  demo: Demo,
  source,
  scenarios: [
    { id: "states", title: "输入状态", description: "默认、占位、禁用和错误；label 与描述均显式关联。" },
    { id: "types", title: "原生类型", description: "email / password / file 等原生 attrs 透传。" },
    { id: "playground", title: "受控实验区", description: "v-model、disabled 与 aria-invalid 独立控制。" },
  ],
  api: [
    {
      name: "modelValue / defaultValue",
      kind: "model",
      description: "字符串或数字；modelValue 使用 v-model，defaultValue 用于非受控初始值。",
    },
    { name: "update:modelValue", kind: "event", description: "输入值变化时发出 string | number。" },
    {
      name: "native input attrs",
      kind: "prop",
      description:
        "type、name、placeholder、disabled、required、autocomplete、aria-* 等原生属性直接透传，不另造 props。",
    },
    { name: "class", kind: "prop", description: "追加语义化样式类；错误状态由原生 aria-invalid=true 驱动。" },
  ],
});
