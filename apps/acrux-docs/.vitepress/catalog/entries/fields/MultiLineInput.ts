import { defineReferenceEntry } from "../../types";
import Demo from "./MultiLineInputDemo.vue";
import source from "./MultiLineInputDemo.vue?raw";

export default defineReferenceEntry({
  summary: "编辑 string[]，支持增删行、Enter 插入下一行及 Backspace 删除空行，并保持可预测焦点。",
  demo: Demo,
  source,
  scenarios: [
    { id: "empty", title: "空数组", description: "没有输入行时仍保留添加入口。" },
    { id: "multiple", title: "多行值", description: "数组顺序与输入行一一对应。" },
    { id: "add-remove", title: "增删行", description: "删除按钮与输入框等高并共享边界；添加动作与行组保持独立间距。" },
    { id: "enter", title: "Enter 插入", description: "非输入法组合状态下，在当前行后插入并聚焦空行。" },
    { id: "backspace", title: "Backspace 删除空行", description: "在非首行的空输入上退格，删除该行并聚焦上一行行尾。" },
    { id: "disabled", title: "禁用", description: "输入、添加与删除按钮同时禁用。" },
  ],
  api: [
    { name: "modelValue", kind: "model", description: "string[] v-model，默认空数组；每次编辑提交新的字符串数组。" },
    { name: "placeholder", kind: "prop", description: "各行原生输入的占位文本，默认空字符串。" },
    { name: "addText", kind: "prop", description: "添加按钮文本，默认“添加”。" },
    { name: "rowLabel", kind: "prop", description: "(index) => string，生成每行输入的可访问名称。" },
    { name: "removeLabel", kind: "prop", description: "(index) => string，生成每行删除按钮的可访问名称。" },
    { name: "disabled", kind: "prop", description: "禁用所有行及增删操作，默认 false。" },
    { name: "class", kind: "prop", description: "合并到 multi-line-input 根元素。" },
    {
      name: "update:modelValue",
      kind: "event",
      description: "输入、增删行及键盘操作时触发；IME 组合中的 Enter/Backspace 被忽略。",
    },
  ],
});
