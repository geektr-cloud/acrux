import { defineReferenceEntry } from "../../types";
import Demo from "./RouteDemo.vue";
import source from "./RouteDemo.vue?raw";

export default defineReferenceEntry({
  summary: "把字符串或 RouteLocationRaw 目标交给 RouterLink；无目标时降级为静态 span 和空值。",
  demo: Demo,
  source,
  scenarios: [
    { id: "variants", title: "全部 variants", description: "raw 使用下划线，其余值套用对应 Badge。" },
    {
      id: "targets",
      title: "有目标与无目标",
      description: "覆盖字符串、对象目标、null、空串、自定义默认插槽与长文本。",
    },
    {
      id: "navigation",
      title: "Memory router 动作",
      description: "使用文档应用的内存 history 执行 push、replace 和 back，不发网络请求。",
    },
    { id: "playground", title: "本地 playground", description: "切换目标是否存在并循环切换 variant。" },
  ],
  api: [
    { name: "to", kind: "prop", description: "RouteLocationRaw、null 或 undefined；假值不渲染 RouterLink。" },
    {
      name: "variant",
      kind: "prop",
      description: "raw、default、secondary、destructive、outline、ghost、link；默认 raw。",
    },
    { name: "default", kind: "slot", description: "链接或静态文本内容；缺省为 EmptyValue。" },
    { name: "class / attrs", kind: "prop", description: "class 与 attrs 透传到 RouterLink 或无目标 span。" },
  ],
});
