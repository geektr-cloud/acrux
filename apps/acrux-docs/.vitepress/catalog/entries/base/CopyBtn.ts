import { defineReferenceEntry } from "../../types";
import Demo from "./CopyBtnDemo.vue";
import source from "./CopyBtnDemo.vue?raw";

export default defineReferenceEntry({
  summary: "把非空文本写入剪贴板，用图标与 live region 报告成功，并显示可感知的失败反馈。",
  demo: Demo,
  source,
  scenarios: [
    { id: "states", title: "可用、禁用与空值", description: "disabled 或空 value 都会禁用按钮。" },
    {
      id: "feedback",
      title: "成功与确定性失败",
      description: "真实复制走 Async Clipboard；失败分支仅在点击时注入拒绝。",
    },
    { id: "playground", title: "受控实验区", description: "编辑本地文本，并选择真实复制或模拟失败。" },
  ],
  api: [
    { name: "value", kind: "prop", description: "必填的待复制文本；空字符串会禁用操作。" },
    { name: "label", kind: "prop", description: "图标按钮的 aria-label，默认“复制”。" },
    { name: "copiedText", kind: "prop", description: "成功反馈文本，默认“已复制”；以 sr-only status 播报。" },
    { name: "failedText", kind: "prop", description: "失败反馈文本，默认“复制失败”；以可见 destructive status 呈现。" },
    { name: "disabled", kind: "prop", description: "禁用复制，默认 false。" },
    { name: "class", kind: "prop", description: "合并到外层 span。" },
  ],
});
