import { defineReferenceEntry } from "../../types";
import Demo from "./RemovalBtnDemo.vue";
import source from "./RemovalBtnDemo.vue?raw";

export default defineReferenceEntry({
  summary:
    "把删除触发器与 ConfirmPopover 组合为完整流程；确认层默认使用红色垃圾桶，失败保留确认层，成功后由调用方接收 removed。",
  demo: Demo,
  source,
  scenarios: [
    { id: "closed", title: "关闭状态", description: "初始仅显示删除触发器，点击后才打开确认。" },
    { id: "open", title: "打开与取消", description: "点击删除打开确认；取消或外部关闭不会执行删除。" },
    {
      id: "buttons",
      title: "文字确认按钮",
      description: "actionLayout=buttons 显示确认与取消文字按钮，而不是仅用图标。",
    },
    {
      id: "loading",
      title: "删除进行中",
      description: "打开并确认后，本地 Promise 不 settle；确认、取消与 dismiss 均被阻止。",
      clientOnly: true,
    },
    { id: "failure", title: "失败保持开放", description: "确认后写入 status.error；确认层保持开放并显示错误。" },
    { id: "success", title: "成功与 removed", description: "确认成功且无 status.error 后关闭，并发出 removed。" },
  ],
  api: [
    { name: "message", kind: "prop", description: "必填确认问题或后果说明。" },
    { name: "ctx", kind: "prop", description: "必填 Removal<unknown> 元组；提供 loading、error 与实际 remove 命令。" },
    {
      name: "label",
      kind: "prop",
      description: "可选可见触发器文本；缺省时仅显示图标，并以 triggerLabel 提供可访问名称。",
    },
    { name: "triggerLabel", kind: "prop", description: "无可见 label 时的 aria-label 与 title，默认“删除”。" },
    {
      name: "confirmLabel / cancelLabel / errorText",
      kind: "prop",
      description: "透传给确认层的可访问名称与可选错误覆盖文案。",
    },
    {
      name: "actionLayout",
      kind: "prop",
      description: "透传确认层按钮形态；icons 默认红色垃圾桶，buttons 显示确认/取消文字。",
    },
    { name: "removed", kind: "event", description: "仅在删除成功且确认层关闭后发出。" },
    { name: "default", kind: "slot", description: "覆盖触发按钮内 label 位置的内容，不替换整个触发器。" },
  ],
});
