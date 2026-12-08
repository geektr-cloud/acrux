import { defineReferenceEntry } from "../../types";
import Demo from "./ConfirmPopoverDemo.vue";
import source from "./ConfirmPopoverDemo.vue?raw";

export default defineReferenceEntry({
  summary: "受控确认气泡：支持触发器或外部锚点、异步门禁、失败错误与成功 removed，并提供列表友好的组合式封装。",
  demo: Demo,
  source,
  scenarios: [
    { id: "closed", title: "受控关闭", description: "v-model:open 初始为 false，点击 trigger 打开。" },
    { id: "open", title: "受控打开", description: "初始 open=true；取消只更新 open，不执行命令。" },
    { id: "buttons", title: "文字确认按钮", description: "actionLayout=buttons 用完整文字按钮呈现确认和取消。" },
    {
      id: "loading",
      title: "异步进行中",
      description: "ctx.status.loading=true；确认与取消禁用，Escape 和外部交互不能关闭。",
      clientOnly: true,
    },
    {
      id: "failure",
      title: "失败保持开放",
      description: "点击确认后写入本地错误；open 保持 true，错误通过 role=alert 呈现。",
    },
    { id: "success", title: "成功关闭", description: "命令完成且无错误后关闭并发出 removed。" },
    {
      id: "composable",
      title: "useConfirmPopover 锚定列表行",
      description: "open(event, id) 记录当前锚点与实体；同一个 ConfirmPopover 服务多行。",
    },
  ],
  api: [
    { name: "v-model:open", kind: "model", description: "布尔受控开关；loading 时拒绝关闭。" },
    { name: "message", kind: "prop", description: "必填确认说明。" },
    { name: "ctx", kind: "prop", description: "ConfirmAction：AsyncStatus 与 execute 元组，或完整 Removal 元组。" },
    { name: "anchor", kind: "prop", description: "可选 Reka ReferenceElement；提供时使用外部锚点而非 trigger slot。" },
    {
      name: "confirmVariant",
      kind: "prop",
      description: "secondary 默认显示 Check；destructive 使用红色 Trash2，供删除流程表达危险操作。",
    },
    {
      name: "actionLayout",
      kind: "prop",
      description: "icons 默认仅显示图标；buttons 显示 confirmLabel / cancelLabel 文字按钮。",
    },
    {
      name: "confirmLabel / cancelLabel / errorText",
      kind: "prop",
      description: "确认与取消图标的 aria-label，以及可选错误覆盖文案。",
    },
    { name: "removed", kind: "event", description: "execute 完成且没有 status.error 后发出，同时关闭 popover。" },
    { name: "trigger", kind: "slot", description: "未传 anchor 时使用的唯一触发元素。" },
    {
      name: "useConfirmPopover(options)",
      kind: "function",
      description: "接收 message、useRemoval、文案及 onRemoved；返回 open(event, id)、close 与 ConfirmPopover。",
    },
  ],
});
