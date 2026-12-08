import { defineReferenceEntry } from "../../types";
import Demo from "./UUIDDemo.vue";
import source from "./UUIDDemo.vue?raw";

export default defineReferenceEntry({
  summary: "默认展示 UUID 尾部高熵片段，可复制完整值，也可关闭截短。",
  demo: Demo,
  source,
  scenarios: [
    { id: "short", title: "默认截短", description: "显示末 12 位，title 与复制内容仍是完整 UUID。" },
    { id: "variants", title: "统一展示变体", description: "raw 与六种 Badge 变体共享复制和截短行为。" },
    { id: "full", title: "完整值", description: "short=0 禁用截短；另展示 copy=false 的纯文本形式。" },
    { id: "empty", title: "空值", description: "空字符串显示 EmptyValue，不显示复制按钮。" },
  ],
  api: [
    { name: "value", kind: "prop", description: "完整 UUID；title 与复制操作始终使用该值。" },
    {
      name: "variant",
      kind: "prop",
      description: "raw、default、secondary、destructive、outline、ghost、link；默认 raw。",
    },
    { name: "short", kind: "prop", description: "保留末尾字符数，默认 12；0 表示完整显示。" },
    { name: "copy", kind: "prop", description: "是否显示复制按钮，默认 true。" },
    { name: "copyLabel / copiedText / copyFailedText", kind: "prop", description: "复制名称与反馈文案。" },
    { name: "class / attrs", kind: "prop", description: "合并根元素 class，并透传其他 HTML attrs。" },
  ],
});
