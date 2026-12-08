import { defineReferenceEntry } from "../../types";
import Demo from "./BackButtonDemo.vue";
import source from "./BackButtonDemo.vue?raw";

export default defineReferenceEntry({
  summary: "优先调用 vue-router 返回上一页；无历史时改用 to fallback，两者都没有则禁用。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "states",
      title: "fallback、禁用与插槽",
      description: "在组件自己的 memory router 中展示 to、label 和默认插槽。",
    },
    { id: "history", title: "历史返回", description: "点击准备本地历史；返回在 memory router 完成，文档 URL 不变。" },
    { id: "playground", title: "受控实验区", description: "编辑返回文案并观察隔离路由的 fallback 导航。" },
  ],
  api: [
    {
      name: "to",
      kind: "prop",
      description:
        "可选 RouteLocationRaw；没有可返回历史时通过 router.push 使用。是否有历史以 window.history.state.back 判定。",
    },
    { name: "label", kind: "prop", description: "默认插槽的返回文案，默认“返回”。" },
    { name: "class", kind: "prop", description: "合并到 Button 根元素。" },
    { name: "default", kind: "slot", description: "自定义按钮文字内容，替代 label。" },
  ],
});
