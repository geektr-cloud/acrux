import { defineReferenceEntry } from "../../types";
import Demo from "./PageEntryDemo.vue";
import source from "./PageEntryDemo.vue?raw";

export default defineReferenceEntry({
  summary: "列表页外壳按 loading、error、empty、content 的优先级渲染，并用 items 长度判定空态。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "states",
      title: "四种页面状态",
      description: "并列展示加载、错误、空列表与内容；create / retry 由监听器启用。",
    },
    { id: "slots", title: "全部自定义插槽", description: "覆盖 skeleton、error、empty、default、actions 与 toolbar。" },
    { id: "playground", title: "状态迁移实验区", description: "以本地 fixture 切换四态并记录 create / retry 事件。" },
  ],
  api: [
    { name: "title", kind: "prop", description: "必填页面标题。" },
    { name: "description", kind: "prop", description: "可选标题下说明。" },
    { name: "loading", kind: "prop", description: "加载态，优先于 error 与 empty，并设置 aria-busy。" },
    { name: "error", kind: "prop", description: "任意错误值；truthy 时进入错误态，优先于空态。" },
    { name: "items", kind: "prop", description: "列表数据；仅 length === 0 时为空，undefined / null 不视为空。" },
    { name: "class", kind: "prop", description: "合并到 section 根元素。" },
    { name: "createLabel", kind: "prop", description: "新建按钮名称，默认“新建”。" },
    { name: "refreshLabel", kind: "prop", description: "内容态头部刷新按钮名称，默认“刷新”。" },
    { name: "retryLabel", kind: "prop", description: "错误态重试按钮文本，默认“重试”。" },
    { name: "loadingLabel", kind: "prop", description: "加载态的屏幕阅读器文本，默认“加载中”。" },
    { name: "emptyTitle", kind: "prop", description: "空态标题，默认“暂无数据”。" },
    { name: "emptyDescription", kind: "prop", description: "可选空态说明。" },
    { name: "errorTitle", kind: "prop", description: "错误态标题，默认“获取失败”。" },
    { name: "create", kind: "event", description: "头部或默认空态的新建意图；仅注册监听器时显示按钮。" },
    { name: "retry", kind: "event", description: "刷新或错误重试意图；仅注册监听器时显示对应按钮。" },
    { name: "default", kind: "slot", description: "内容态正文。" },
    { name: "actions", kind: "slot", description: "头部自定义操作，位于内置新建 / 刷新之前。" },
    { name: "toolbar", kind: "slot", description: "标题与状态之间的工具栏；空态仍保留。" },
    { name: "skeleton", kind: "slot", description: "替换默认加载骨架。" },
    { name: "error", kind: "slot", description: "替换完整默认错误内容。" },
    { name: "empty", kind: "slot", description: "替换完整默认空态内容。" },
  ],
});
