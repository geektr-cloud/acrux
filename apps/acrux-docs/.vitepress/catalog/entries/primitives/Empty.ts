import { defineReferenceEntry } from "../../types";
import Demo from "./EmptyDemo.vue";
import source from "./EmptyDemo.vue?raw";

export default defineReferenceEntry({
  summary: "空态布局，组合媒体、标题、说明与操作内容，支持两种媒体变体。",
  demo: Demo,
  source,
  scenarios: [
    { id: "composition", title: "完整空态", description: "六个公开组件及操作插槽。" },
    { id: "media", title: "媒体变体", description: "default 与 icon。" },
    { id: "playground", title: "受控实验区", description: "在空态与固定结果之间切换。" },
  ],
  api: [
    {
      name: "EmptyMedia.variant",
      kind: "prop",
      description: "default、icon，默认 default；icon 增加方形背景与固定图标尺寸。",
    },
    {
      name: "EmptyHeader / EmptyMedia / EmptyTitle / EmptyDescription",
      kind: "slot",
      description: "头部各区域均提供默认插槽，可替换图标与文案。",
    },
    {
      name: "EmptyContent",
      kind: "slot",
      description: "默认插槽放置操作或补充内容；所有结构组件支持追加 class 与原生属性。",
    },
  ],
});
