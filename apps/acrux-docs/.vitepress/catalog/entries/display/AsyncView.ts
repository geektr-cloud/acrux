import { defineReferenceEntry } from "../../types";
import Demo from "./AsyncViewDemo.vue";
import source from "./AsyncViewDemo.vue?raw";

export default defineReferenceEntry({
  summary: "defineAsyncView 为动态组件提供 Spinner 加载状态、轻量局部错误与只重跑 loader 的重试边界。",
  demo: Demo,
  source,
  scenarios: [
    { id: "success", title: "加载成功", description: "本地 loader 在固定 20ms 后 resolve，并渲染动态内容。" },
    {
      id: "error",
      title: "加载失败",
      description: "本地 loader 在固定 20ms 后 reject，显示 AsyncError。",
      clientOnly: true,
    },
    {
      id: "retry",
      title: "失败后重试成功",
      description: "首次 loader 确定 reject；点击重试后第二次 resolve，不刷新宿主页面。",
      clientOnly: true,
    },
    {
      id: "loading",
      title: "持续加载",
      description: "永久 pending 的 loader 保持 Spinner、loadingText 与 role=status。",
      clientOnly: true,
    },
  ],
  api: [
    {
      name: "defineAsyncView(loader, options?)",
      kind: "function",
      description: "接收返回 { default: Component } 的异步 loader，返回保留 attrs 与 slots 的组件。",
    },
    { name: "options.loadingText", kind: "option", description: "加载状态文本，默认“加载中…”。" },
    { name: "options.errorText", kind: "option", description: "错误标题，默认“加载失败”。" },
    { name: "options.retryLabel", kind: "option", description: "重试按钮文本，默认“重试”。" },
    {
      name: "createAsyncLoaderRetry()",
      kind: "function",
      description:
        "返回 { retry, onError, withRetryBoundary }，为 defineAsyncComponent 提供 loader 重试和局部边界重建；需要自定义错误 UI 时使用。",
    },
    {
      name: "retry 行为",
      kind: "function",
      description: "内部重试边界仅重新执行失败 loader，并通过 key 替换异步组件实例。",
    },
  ],
});
