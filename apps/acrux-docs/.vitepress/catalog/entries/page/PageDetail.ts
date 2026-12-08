import { defineReferenceEntry } from "../../types";
import Demo from "./PageDetailDemo.vue";
import source from "./PageDetailDemo.vue?raw";

export default defineReferenceEntry({
  summary: "详情页外壳内置 BackButton，按 loading、error、empty、content 的优先级渲染，empty 由显式布尔值控制。",
  demo: Demo,
  source,
  scenarios: [
    { id: "states", title: "四种页面状态", description: "并列展示加载、错误、空详情与内容；retry 由监听器启用。" },
    { id: "slots", title: "全部自定义插槽", description: "覆盖 skeleton、error、empty、default 与 actions。" },
    { id: "playground", title: "状态迁移实验区", description: "在隔离 memory history 中切换四态并记录 retry。" },
  ],
  api: [
    { name: "title", kind: "prop", description: "必填详情标题。" },
    { name: "description", kind: "prop", description: "可选标题下说明。" },
    { name: "loading", kind: "prop", description: "加载态，优先于 error 与 empty，并设置 aria-busy。" },
    { name: "error", kind: "prop", description: "任意错误值；truthy 时进入错误态，优先于空态。" },
    { name: "empty", kind: "prop", description: "显式空态开关，默认 false。" },
    { name: "class", kind: "prop", description: "合并到 section 根元素。" },
    { name: "backTo", kind: "prop", description: "透传给 BackButton 的 vue-router fallback 目标。" },
    { name: "backLabel", kind: "prop", description: "透传给 BackButton 的默认返回文案。" },
    { name: "retryLabel", kind: "prop", description: "头部与错误态重试按钮文本，默认“重试”。" },
    { name: "loadingLabel", kind: "prop", description: "加载态的屏幕阅读器文本，默认“加载中”。" },
    { name: "emptyTitle", kind: "prop", description: "空态标题，默认“暂无数据”。" },
    { name: "emptyDescription", kind: "prop", description: "可选空态说明。" },
    { name: "errorTitle", kind: "prop", description: "错误态标题，默认“获取失败”。" },
    { name: "retry", kind: "event", description: "内容头部或错误态的重试意图；仅注册监听器时显示按钮。" },
    { name: "default", kind: "slot", description: "内容态详情正文，内容容器提供纵向间距。" },
    { name: "actions", kind: "slot", description: "标题右侧的自定义操作，位于内置重试之前。" },
    { name: "skeleton", kind: "slot", description: "替换默认加载骨架。" },
    { name: "error", kind: "slot", description: "替换完整默认错误内容。" },
    { name: "empty", kind: "slot", description: "替换完整默认空态内容。" },
  ],
});
