import { defineReferenceEntry } from "../../types";
import Demo from "./NoticeDemo.vue";
import source from "./NoticeDemo.vue?raw";

export default defineReferenceEntry({
  summary: "以四种语义 tone 呈现提示，支持低强度填充、标题、正文、操作与 role 覆盖。",
  demo: Demo,
  source,
  scenarios: [
    { id: "tones", title: "四种 tone × filled", description: "四种 tone 均有描边，filled 追加低透明度语义背景。" },
    {
      id: "title-actions",
      title: "标题、正文与操作",
      description: "标题可选；actions 插槽保留在文档流中，并可触发本地状态变化。",
    },
    {
      id: "roles",
      title: "默认与显式 role",
      description: "error 默认 alert，其余默认 status；显式 role 可覆盖默认语义。",
    },
  ],
  api: [
    { name: "tone", kind: "prop", description: "info、success、warning、error，默认 info。" },
    { name: "filled", kind: "prop", description: "是否添加低透明度语义背景，默认 false。" },
    { name: "title", kind: "prop", description: "可选标题；缺省时不渲染 AlertTitle。" },
    { name: "role", kind: "prop", description: "显式 status 或 alert；默认由 tone 决定。" },
    { name: "default", kind: "slot", description: "可选中性正文，渲染为 AlertDescription。" },
    { name: "actions", kind: "slot", description: "可选操作区，支持换行并保持在文档流中。" },
    { name: "class / attrs", kind: "prop", description: "class 合并到 Alert，其他 attrs 透传。" },
  ],
});
