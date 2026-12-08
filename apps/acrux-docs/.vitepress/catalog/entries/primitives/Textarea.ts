import { defineReferenceEntry } from "../../types";
import Demo from "./TextareaDemo.vue";
import source from "./TextareaDemo.vue?raw";

export default defineReferenceEntry({
  summary: "原生多行输入的样式封装，支持受控文本、原生约束、禁用、无效与只读状态。",
  demo: Demo,
  source,
  scenarios: [
    { id: "basic", title: "标签与说明", description: "可见 Label、持久说明与原生 rows / maxlength。" },
    { id: "states", title: "禁用、只读与无效", description: "原生 attrs 落到 textarea，无效状态关联错误文本。" },
    { id: "playground", title: "受控多行文本", description: "v-model、字符计数及固定恢复与清空操作。" },
  ],
  api: [
    {
      name: "modelValue (v-model)",
      kind: "model",
      description: "string / number 受控值；非受控初始值使用 defaultValue。",
    },
    { name: "update:modelValue", kind: "event", description: "输入时发出新的 string / number 值。" },
    { name: "class", kind: "prop", description: "追加尺寸、缩放与状态样式。" },
    {
      name: "native textarea attrs",
      kind: "prop",
      description: "id、name、rows、maxlength、disabled、readonly、aria-* 等由 Vue 落到原生 textarea。",
    },
  ],
});
