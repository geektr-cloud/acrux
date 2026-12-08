import { defineReferenceEntry } from "../../types";
import Demo from "./LinkDemo.vue";
import source from "./LinkDemo.vue?raw";

export default defineReferenceEntry({
  summary: "展示并复制 URL；仅 HTTP(S) 与可解析相对地址成为新窗口链接，其余协议安全降级为文本。",
  demo: Demo,
  source,
  scenarios: [
    { id: "variants", title: "全部 variants", description: "raw 与六种 Badge variant 均可承载安全外链。" },
    {
      id: "values",
      title: "空值与非法 URL",
      description: "无 href 显示空值；危险协议和不可解析 URL 不生成锚点，但仍可复制原值。",
    },
    {
      id: "content",
      title: "标签、提示与长文本",
      description: "覆盖 label 回退、自定义新窗口提示、复制文案及长内容截断。",
    },
    {
      id: "playground",
      title: "本地 playground",
      description: "本地循环切换安全地址、非法协议与空值，并切换 variant。",
    },
  ],
  api: [
    { name: "label", kind: "prop", description: "可选显示文本；缺省时显示原始 href。" },
    { name: "href", kind: "prop", description: "string、null 或 undefined；空值显示 EmptyValue。" },
    {
      name: "variant",
      kind: "prop",
      description: "raw、default、secondary、destructive、outline、ghost、link；默认 raw。",
    },
    { name: "copyLabel", kind: "prop", description: "复制按钮的可访问名称，默认“复制链接”。" },
    { name: "copiedText", kind: "prop", description: "复制成功后的 live region 文案。" },
    { name: "copyFailedText", kind: "prop", description: "复制失败后的可见错误与 live region 文案。" },
    { name: "newWindowHint", kind: "prop", description: "安全锚点中的屏幕阅读器新窗口提示。" },
    { name: "class / attrs", kind: "prop", description: "class 合并到外层 span，其余 attrs 透传。" },
  ],
});
