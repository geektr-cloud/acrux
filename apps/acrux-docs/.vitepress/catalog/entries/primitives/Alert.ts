import { defineReferenceEntry } from "../../types";
import Demo from "./AlertDemo.vue";
import source from "./AlertDemo.vue?raw";

export default defineReferenceEntry({
  summary: "以 role=alert 呈现即时消息，组合图标、标题、说明与操作区域。",
  demo: Demo,
  source,
  scenarios: [
    { id: "variants", title: "语义变体", description: "default 与 destructive。" },
    { id: "composition", title: "完整组合", description: "四个公开组件及默认插槽。" },
    { id: "playground", title: "受控实验区", description: "切换变体、关闭并恢复提示。" },
  ],
  api: [
    { name: "Alert.variant", kind: "prop", description: "default、destructive，默认 default。" },
    {
      name: "AlertTitle / AlertDescription",
      kind: "slot",
      description: "默认插槽放置标题与说明；支持追加 class 和原生属性。",
    },
    { name: "AlertAction", kind: "slot", description: "默认插槽放置操作；Alert 自动预留操作区域。" },
  ],
});
