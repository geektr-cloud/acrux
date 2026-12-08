import { defineReferenceEntry } from "../../types";
import Demo from "./AsyncErrorDemo.vue";
import source from "./AsyncErrorDemo.vue?raw";

export default defineReferenceEntry({
  summary: "把异步 rejection 呈现为带 destructive 左边框的轻量错误行，并始终提供明确的重试动作。",
  demo: Demo,
  source,
  scenarios: [
    { id: "error", title: "Error 与字符串错误", description: "Error 显示 message，其他值通过 String 转换。" },
    { id: "without-error", title: "无 error 详情", description: "error 缺省时仍保留标题与重试按钮，但不渲染正文。" },
    { id: "retry", title: "重试恢复", description: "点击重试触发 retry 事件，本地切换为成功 Notice。" },
  ],
  api: [
    { name: "error", kind: "prop", description: "任意 rejection 值；Error 使用 message，null/undefined 不显示正文。" },
    { name: "title", kind: "prop", description: "错误标题，默认“加载失败”。" },
    { name: "retryLabel", kind: "prop", description: "重试按钮文本，默认“重试”。" },
    { name: "retry", kind: "event", description: "点击重试按钮时触发，无事件参数。" },
    { name: "class / attrs", kind: "prop", description: "class 合并到 async-error 根元素，其他 attrs 透传。" },
  ],
});
