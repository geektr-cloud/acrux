import { defineReferenceEntry } from "../../types";
import Demo from "./FormShellDemo.vue";
import source from "./FormShellDemo.vue?raw";

export default defineReferenceEntry({
  summary: "原生 form 外壳：串联可选校验、提交命令、异步错误与 close 意图，字段仍由调用方组合。",
  demo: Demo,
  source,
  scenarios: [
    { id: "default", title: "默认表单", description: "默认 slot 只承载字段；保存与取消使用内置文案。" },
    { id: "validation", title: "校验返回 false", description: "提交不会执行；组件把焦点送到首个 data-invalid 字段。" },
    {
      id: "pending",
      title: "本地 pending",
      description: "点击保存后校验 Promise 不 settle；pending 禁用保存与取消并阻止重复提交。",
      clientOnly: true,
    },
    { id: "status-error", title: "外部 status.error", description: "已有异步错误由 Notice 呈现，表单保持挂载。" },
    { id: "throw", title: "提交命令抛错", description: "点击保存；抛出的 Error 转为局部错误，不触发 close。" },
    { id: "success", title: "成功后 close", description: "提交 Promise 成功且 status.error 为空时发出 close。" },
    {
      id: "cancel",
      title: "取消与 close",
      description: "取消是 type=button，不运行校验或提交，只发出同一个 close 事件。",
    },
    {
      id: "custom",
      title: "自定义文案与字段",
      description: "覆盖按钮和错误标题，并通过默认 slot 放入说明与多个字段。",
    },
  ],
  api: [
    { name: "title", kind: "prop", description: "必填标题，同时通过 FieldLegend 与 aria-labelledby 命名表单。" },
    { name: "status", kind: "prop", description: "必填 AsyncStatus；loading 参与 busy，error 参与保存失败呈现。" },
    {
      name: "validate",
      kind: "prop",
      description: "可选 () => boolean | Promise<boolean>；false 时跳过 submit 并聚焦无效字段。",
    },
    { name: "submit", kind: "prop", description: "必填 () => unknown | Promise<unknown>；抛错会留在表单内显示。" },
    {
      name: "saveLabel / savingLabel / cancelLabel",
      kind: "prop",
      description: "保存、进行中与取消文案，默认“保存”/“保存中…”/“取消”。",
    },
    {
      name: "errorTitle / unknownErrorText",
      kind: "prop",
      description: "错误 Notice 标题与非 Error 异常的兜底文案。",
    },
    { name: "close", kind: "event", description: "保存成功或点击取消时发出；卸载、导航等后续行为由调用方决定。" },
    { name: "default", kind: "slot", description: "表单字段内容，由 FieldGroup 承载。" },
  ],
});
