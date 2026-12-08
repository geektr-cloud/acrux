import { defineReferenceEntry } from "../../types";
import Demo from "./EntitySelectDemo.vue";
import source from "./EntitySelectDemo.vue?raw";

export default defineReferenceEntry({
  summary: "面向实体列表的字符串 id 多选，组合搜索、当前结果全选、失效项清理与只读展示。",
  demo: Demo,
  source,
  scenarios: [
    { id: "loading", title: "加载中", description: "status.loading 显示骨架，不渲染选择触发器。" },
    { id: "error", title: "加载错误", description: "status.error 显示 alert，并关联到控件的可访问描述。" },
    { id: "empty", title: "无候选实体", description: "items=[] 时使用静态空态，不创建弹出层。" },
    { id: "readonly", title: "只读", description: "editable=false 展示已选实体，不提供编辑触发器。" },
    { id: "search-empty", title: "搜索无结果", description: "默认关闭；点击选择按钮后搜索“不存在”，查看局部空态。" },
    {
      id: "stale-cleanup",
      title: "失效项清理",
      description: "model 含 items 之外的 id；点击“清理失效项”仅保留已知 id。",
    },
    {
      id: "select-all",
      title: "全选当前结果",
      description: "打开后可先搜索，再全选 filtered；preFilterFn 之外的项不会加入。",
    },
    {
      id: "disabled",
      title: "不可编辑",
      description: "组件没有 disabled prop；此场景以 editable=false 呈现不可编辑态。",
    },
    {
      id: "playground",
      title: "本地状态实验区",
      description: "按钮切换确定的 loading/error/editable fixture，不发网络请求。",
    },
  ],
  api: [
    { name: "modelValue", kind: "model", description: "string[] v-model，默认空数组；保存实体 id 而不是完整实体。" },
    { name: "items", kind: "prop", description: "必填的完整候选数组；失效项判断始终基于该完整数组。" },
    { name: "status", kind: "prop", description: "AsyncStatus，默认 { loading: false, error: null }。" },
    { name: "preFilterFn", kind: "prop", description: "搜索前过滤候选项；不会把被过滤项误判为失效项。" },
    { name: "transformFn", kind: "prop", description: "必填；(item) 映射为 id、searchText、title 与可选 summary。" },
    { name: "placeholder", kind: "prop", description: "未选择时的文本，默认“未选择”。" },
    { name: "editable", kind: "prop", description: "是否允许编辑，默认 true；false 时只展示已选标签。" },
    { name: "cleanupEnabled", kind: "prop", description: "是否允许清理失效 id，默认 true；仍需 editable 且无错误。" },
    { name: "searchLabel", kind: "prop", description: "弹出层搜索输入的可访问名称。" },
    { name: "searchPlaceholder", kind: "prop", description: "搜索输入占位文本，默认“搜索…”。" },
    { name: "selectAllText", kind: "prop", description: "全选当前 filtered 结果按钮的名称，默认“全选当前结果”。" },
    { name: "cleanupText", kind: "prop", description: "失效项清理按钮文本，默认“清理失效项”。" },
    { name: "emptyText", kind: "prop", description: "无候选或搜索无结果时的文本，默认“无匹配结果”。" },
    { name: "errorText", kind: "prop", description: "异步错误文本，默认“加载候选项失败”。" },
    { name: "class", kind: "prop", description: "合并到 entity-select 根元素。" },
    { name: "update:modelValue", kind: "event", description: "切换选项、全选当前结果或清理失效项时提交 id 数组。" },
  ],
});
