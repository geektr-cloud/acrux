import { defineReferenceEntry } from "../../types";
import Demo from "./SelectDemo.vue";
import source from "./SelectDemo.vue?raw";

export default defineReferenceEntry({
  summary: "基于 Reka Select 的泛型单选字段，支持自定义转换、预过滤、清除及确定性的异步状态。",
  demo: Demo,
  source,
  scenarios: [
    { id: "empty", title: "未选择", description: "model=null 时展示 placeholder；弹出层默认关闭。" },
    { id: "selected", title: "已选择", description: "点击触发器可打开选项并更换值。" },
    { id: "clearable", title: "可清除", description: "有值且未禁用、未加载时显示清除按钮，清除后焦点回到触发器。" },
    { id: "loading", title: "加载中", description: "status.loading 禁用触发器并在其中显示骨架。" },
    { id: "error", title: "加载错误", description: "status.error 显示 alert，并追加到 trigger 的 aria-describedby。" },
    { id: "disabled", title: "禁用", description: "禁用触发器；即使 clearable 也不显示清除按钮。" },
    {
      id: "no-options",
      title: "空选项数组",
      description: "items=[] 没有额外 emptyText prop；触发器仍展示 placeholder。",
    },
    { id: "long-text", title: "长文本", description: "打开弹出层查看长标签的截断与滚动行为。" },
    {
      id: "playground",
      title: "本地状态实验区",
      description: "按钮切换 model、clearable、disabled 与 AsyncStatus，不发网络请求。",
    },
  ],
  api: [
    { name: "modelValue", kind: "model", description: "V | null v-model，默认 null；V 为 Reka UI AcceptableValue。" },
    { name: "items", kind: "prop", description: "必填的泛型候选数组。" },
    { name: "status", kind: "prop", description: "AsyncStatus，默认 { loading: false, error: null }。" },
    { name: "preFilterFn", kind: "prop", description: "转换前过滤 items 的可选函数。" },
    {
      name: "transformFn",
      kind: "prop",
      description: "(item) => { value, label }；缺省读取 item.value 与 item.label。",
    },
    { name: "placeholder", kind: "prop", description: "未选择时的占位文本，默认“请选择”。" },
    { name: "disabled", kind: "prop", description: "禁用触发器并隐藏清除按钮，默认 false。" },
    { name: "clearable", kind: "prop", description: "允许把已选值清为 null，默认 false。" },
    { name: "clearText", kind: "prop", description: "清除按钮的可访问名称，默认“清除选择”。" },
    { name: "errorText", kind: "prop", description: "异步错误文本，默认“加载选项失败”。" },
    { name: "class", kind: "prop", description: "合并到 select-field 根元素。" },
    { name: "id", kind: "prop", description: "透传给 SelectTrigger，供外部 label[for] 关联。" },
    { name: "update:modelValue", kind: "event", description: "选择选项或点击清除按钮时提交新值。" },
  ],
});
