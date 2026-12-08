import { defineReferenceEntry } from "../../types";
import Demo from "./TextAreaDemo.vue";
import source from "./TextAreaDemo.vue?raw";

export default defineReferenceEntry({
  summary: '默认编辑纯文本；codec="json" 启用内置 JSON，或注入泛型 codec。无效草稿留在本地，等值更新不打扰编辑。',
  demo: Demo,
  source,
  scenarios: [
    { id: "plain", title: "默认纯文本", description: "不传 codec，v-model 直接绑定字符串，使用普通文本排版。" },
    { id: "json", title: "内置 JSON", description: "codec=json 格式化并解析 JSON；无效草稿保留，外部值可恢复。" },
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
      description: "默认是 string；自定义 codec 时为泛型 T；codec=json 时绑定 JSON 对应的值。",
    },
    {
      name: "codec",
      kind: "prop",
      description: "缺省为纯文本；传 json 使用内置 JSON codec；或传 TextAreaCodec<T> { format, parse }。",
    },
    { name: "disabled", kind: "prop", description: "禁用底层 textarea，默认 false。" },
    { name: "class", kind: "prop", description: "合并到 text-area 包装元素。" },
    { name: "id", kind: "prop", description: "底层 textarea 的 id；未提供时由 useId 生成。" },
    {
      name: "invalidText",
      kind: "prop",
      description: "解析错误文本；JSON 默认“JSON 格式无效”，其他 codec 默认“文本格式无效”。",
    },
    { name: "update:modelValue", kind: "event", description: "纯文本直接写回；codec.parse 成功时提交解析结果。" },
    { name: "update:invalid", kind: "event", description: "每次输入及外部 model 同步后报告当前草稿是否无效。" },
    { name: "error", kind: "slot", description: "自定义解析错误内容；仅无效时渲染。" },
  ],
});
