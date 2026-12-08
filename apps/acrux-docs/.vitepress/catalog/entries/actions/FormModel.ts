import { defineReferenceEntry } from "../../types";
import Demo from "./FormModelDemo.vue";
import source from "./FormModelDemo.vue?raw";

export default defineReferenceEntry({
  summary:
    "useFormModel 把异步编辑器接入 vue-final-modal：create/update 只设置 id 并打开，close 事件驱动关闭与 onClosed。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "create-update",
      title: "真实 create / update",
      description: "点击后才打开模态；create 传 id=undefined，update 传入固定 fixture id。",
    },
    {
      id: "loading",
      title: "异步表单 loading",
      description: "点击新建后 loader 不 settle；模态内显示自定义 loadingText。",
      clientOnly: true,
    },
    {
      id: "error-retry",
      title: "加载失败与确定性重试",
      description: "首次 loader 固定拒绝，点击“重新加载表单”后第二次固定成功，不刷新页面。",
    },
    {
      id: "close",
      title: "close 与 onClosed",
      description: "编辑器取消或保存成功都会发出 close；模态关闭后运行 onClosed。",
    },
  ],
  api: [
    {
      name: "useFormModel(loader, options)",
      kind: "function",
      description:
        "loader 返回 Promise<{ default: FormModelComponent }>；返回 { create, update }，不会在 setup 自动打开。",
    },
    { name: "create()", kind: "function", description: "把 id 设为 undefined 后打开新建表单。" },
    { name: "update(id)", kind: "function", description: "把 id 设为指定字符串后打开编辑表单。" },
    { name: "FormModelProps.id", kind: "prop", description: "编辑器必须接收 string | undefined；undefined 表示新建。" },
    { name: "close", kind: "event", description: "编辑器必须发出的关闭意图；组合式函数接管 modal.close()。" },
    {
      name: "options.title / ariaLabel",
      kind: "option",
      description: "可见标题通过 aria-labelledby 命名模态；无标题时用 ariaLabel。",
    },
    {
      name: "options.loadingText / errorText / retryLabel",
      kind: "option",
      description: "异步边界的加载、错误标题与重试按钮文案。",
    },
    { name: "options.onClosed", kind: "option", description: "模态关闭完成后的回调，适合刷新或清理调用方数据。" },
  ],
});
