import { defineReferenceEntry } from "../../types";
import Demo from "./JsonTextAreaDemo.vue";
import source from "./JsonTextAreaDemo.vue?raw";

export default defineReferenceEntry({
  summary: "以格式化 JSON 编辑 unknown 类型值；无效草稿保留在本地，不覆盖上游最后一个有效值。",
  demo: Demo,
  source,
  scenarios: [
    { id: "valid", title: "有效 JSON", description: "编辑可解析文本后更新 model，并报告 invalid=false。" },
    { id: "invalid", title: "无效草稿", description: "保留无法解析的文本，显示错误且不将该草稿写入 model。" },
    {
      id: "external-update",
      title: "外部 model 更新",
      description: "本地命令替换 model，textarea 同步为新的格式化 JSON。",
    },
    { id: "disabled", title: "禁用", description: "禁用底层 textarea，仍展示当前 JSON。" },
    { id: "error-slot", title: "自定义 error slot", description: "无效时以插槽内容替换 invalidText。" },
  ],
  api: [
    {
      name: "modelValue",
      kind: "model",
      description: "unknown 类型的 v-model；初始 undefined 显示为 null，仅有效 JSON 会写回。",
    },
    { name: "disabled", kind: "prop", description: "禁用底层 textarea，默认 false。" },
    { name: "class", kind: "prop", description: "合并到 json-textarea 包装元素。" },
    { name: "id", kind: "prop", description: "底层 textarea 的 id；未提供时由 useId 生成。" },
    { name: "invalidText", kind: "prop", description: "默认错误文本，默认“JSON 格式无效”。" },
    { name: "update:modelValue", kind: "event", description: "输入可解析为 JSON 时提交解析结果。" },
    { name: "update:invalid", kind: "event", description: "每次输入及外部 model 同步后报告当前草稿是否无效。" },
    { name: "error", kind: "slot", description: "自定义无效 JSON 的错误内容；仅无效时渲染。" },
  ],
});
