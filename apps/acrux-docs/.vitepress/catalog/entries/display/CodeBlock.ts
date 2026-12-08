import { defineReferenceEntry } from "../../types";
import Demo from "./CodeBlockDemo.vue";
import source from "./CodeBlockDemo.vue?raw";

export default defineReferenceEntry({
  summary: "代码默认保持纯文本，注册语言按需高亮，并支持折叠、换行、高度限制、复制与下载。",
  demo: Demo,
  source,
  scenarios: [
    { id: "empty", title: "空值", description: "null 显示 EmptyValue，操作按钮隐藏。" },
    { id: "plain", title: "纯文本", description: "未指定 language 时不加载高亮器。" },
    {
      id: "highlight",
      title: "已注册语言高亮",
      description: "内置 json 注册按需加载本地 Shiki grammar，并提供双主题 token。",
    },
    {
      id: "unknown-language",
      title: "未知语言回退",
      description: "未注册语言保留 language class 与纯文本，不发起高亮加载。",
    },
    {
      id: "over-limit",
      title: "超过高亮上限",
      description: "maxHighlightLength=8 时回退纯文本，避免大文本高亮开销。",
    },
    { id: "collapsible", title: "折叠与展开", description: "对比默认折叠和 defaultExpanded=true 的初始展开区域。" },
    { id: "wrap", title: "换行开关", description: "同一长行对比 wrap=true 的换行与 wrap=false 的横向滚动。" },
    { id: "max-height", title: "最大高度", description: "maxHeight=5rem 时内容区域内部滚动。" },
    {
      id: "actions",
      title: "复制与下载布局",
      description: "展示浮动复制、带标题的复制下载，以及显示文件名的下载按钮。",
    },
    {
      id: "register-language",
      title: "注册自定义语言",
      description: "registerCodeLanguage 注册本地最小 grammar 与别名 rules-demo，无网络请求。",
    },
  ],
  api: [
    { name: "value", kind: "prop", description: "代码文本；空值或 null 显示 EmptyValue。" },
    { name: "language / label", kind: "prop", description: "可选高亮语言与标题；语言需先注册。" },
    { name: "copy / download", kind: "prop", description: "复制默认开启，下载默认关闭。" },
    {
      name: "downloadFilename / downloadShowFilename",
      kind: "prop",
      description: "下载文件名及是否在按钮旁显示文件名。",
    },
    { name: "collapsible / defaultExpanded", kind: "prop", description: "启用折叠并设置初始展开状态。" },
    { name: "wrap / maxHeight", kind: "prop", description: "自动换行默认开启；内容最大高度默认 12rem。" },
    {
      name: "maxHighlightLength",
      kind: "prop",
      description: "允许异步高亮的最大字符数，默认 262144；超限回退纯文本。",
    },
    {
      name: "copyLabel / downloadLabel / expandLabel / collapseLabel",
      kind: "prop",
      description: "覆盖操作的可访问名称。",
    },
    { name: "class / attrs", kind: "prop", description: "合并根元素 class，并透传其他 HTML attrs。" },
    {
      name: "registerCodeLanguage(name, load, aliases?)",
      kind: "function",
      description: "注册懒加载 Shiki grammar 与可选别名；重复名称会抛错。",
    },
  ],
});
