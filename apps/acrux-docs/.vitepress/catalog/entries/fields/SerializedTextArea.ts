import { defineReferenceEntry } from "../../types";
import Demo from "./SerializedTextAreaDemo.vue";
import source from "./SerializedTextAreaDemo.vue?raw";

export default defineReferenceEntry({
  summary: "通过 codec 在泛型 model 与文本草稿之间转换；无效输入留在本地，等值更新不打扰正在编辑的文本。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "valid",
      title: "自定义 number[] codec",
      description: "输入有效数字列表后更新 model；自写回显和父级等值 clone 都保留原始草稿排版。",
    },
    { id: "invalid", title: "无效草稿", description: "解析失败时保留文本与最后的有效 model，并显示错误。" },
    {
      id: "external-update",
      title: "外部 model 更新",
      description: "真正不同的外部值替换无效草稿，并清除内部 invalid 状态。",
    },
    { id: "disabled", title: "禁用", description: "禁用底层 textarea，仍通过 codec 展示当前值。" },
  ],
  api: [
    {
      name: "modelValue",
      kind: "model",
      description: "泛型 T 的受控值；只有 codec.parse 成功时才写回，初始文本由 codec.format 生成。",
    },
    {
      name: "codec",
      kind: "prop",
      description: "必填 SerializedTextCodec<T>：format(value) 生成文本，parse(text) 返回 T 或抛出异常。",
    },
    { name: "disabled", kind: "prop", description: "禁用底层 textarea，默认 false。" },
    { name: "class", kind: "prop", description: "合并到 serialized-textarea 包装元素。" },
    { name: "id", kind: "prop", description: "底层 textarea 的 id；未提供时由 useId 生成。" },
    { name: "invalidText", kind: "prop", description: "默认解析错误文本，默认“文本格式无效”。" },
    { name: "update:modelValue", kind: "event", description: "codec.parse 成功时提交 T 类型结果。" },
    { name: "update:invalid", kind: "event", description: "每次输入及外部 model 同步后报告当前草稿是否无效。" },
    { name: "error", kind: "slot", description: "自定义解析错误内容；仅无效时渲染。" },
  ],
});
