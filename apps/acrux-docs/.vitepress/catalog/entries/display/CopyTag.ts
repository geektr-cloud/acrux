import { defineReferenceEntry } from "../../types";
import Demo from "./CopyTagDemo.vue";
import source from "./CopyTagDemo.vue?raw";

export default defineReferenceEntry({
  summary: "以原始文本或 Badge 展示标签；label 优先于 value，只有非空 value 才提供复制操作。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "variants",
      title: "全部 variants",
      description: "raw 与 Badge 的 default、secondary、destructive、outline、ghost、link。",
    },
    { id: "values", title: "空值、回退与长文本", description: "覆盖无值、空串、仅 value、label 优先及截断长文本。" },
    { id: "copy", title: "复制状态与文案", description: "点击复制按钮观察成功或失败反馈，并自定义三种文案。" },
    { id: "playground", title: "本地 playground", description: "循环切换 variant，并切换是否存在可复制 value。" },
  ],
  api: [
    { name: "label", kind: "prop", description: "可选显示文本；优先于 value。" },
    { name: "value", kind: "prop", description: "可选显示回退及复制值；非空时才显示复制按钮。" },
    {
      name: "variant",
      kind: "prop",
      description: "raw、default、secondary、destructive、outline、ghost、link；默认 raw。",
    },
    { name: "copyLabel", kind: "prop", description: "复制按钮的可访问名称，默认“复制标签”。" },
    { name: "copiedText", kind: "prop", description: "复制成功后 live region 的文案，默认“已复制”。" },
    { name: "copyFailedText", kind: "prop", description: "复制失败后的可见错误与 live region 文案。" },
    { name: "class / attrs", kind: "prop", description: "class 合并到外层 span，其余 attrs 透传。" },
  ],
});
