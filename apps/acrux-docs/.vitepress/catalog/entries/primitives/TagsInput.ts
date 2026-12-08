import { defineReferenceEntry } from "../../types";
import Demo from "./TagsInputDemo.vue";
import source from "./TagsInputDemo.vue?raw";

export default defineReferenceEntry({
  summary: "可增删标签的 Reka 输入组合，支持受控数组、键盘提交、粘贴、上限与禁用。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "composition",
      title: "标签与输入组合",
      description: "Item、ItemText、ItemDelete、Input 及删除按钮自定义 slot。",
    },
    { id: "states", title: "空值与禁用", description: "空数组 placeholder、单项禁用和 Root 禁用。" },
    { id: "playground", title: "受控标签数组", description: "v-model、添加上限与固定外部操作。" },
  ],
  api: [
    { name: "modelValue (v-model)", kind: "model", description: "受控标签数组；非受控场景使用 defaultValue。" },
    {
      name: "addOnTab / addOnBlur / addOnPaste",
      kind: "prop",
      description: "Reka Root 的标签提交方式；delimiter 控制分隔符。",
    },
    {
      name: "max / duplicate / disabled",
      kind: "prop",
      description: "Reka Root 的数量上限、是否允许重复与整体禁用策略。",
    },
    { name: "value / modelIndex / disabled", kind: "prop", description: "TagsInputItem 的值、原数组索引与单项禁用。" },
    { name: "default", kind: "slot", description: "Root 作用域包含 modelValue；ItemDelete 默认 slot 可替换删除图标。" },
    {
      name: "update:modelValue / addTag / removeTag / invalid",
      kind: "event",
      description: "Reka Root 转发的值变化与标签操作事件。",
    },
  ],
});
