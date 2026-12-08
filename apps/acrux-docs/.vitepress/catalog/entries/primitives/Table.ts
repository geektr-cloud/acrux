import { defineReferenceEntry } from "../../types";
import Demo from "./TableDemo.vue";
import source from "./TableDemo.vue?raw";

export default defineReferenceEntry({
  summary: "原生表格语义与紧凑样式的组合，包含 Caption、Empty、Footer 和横向滚动容器。",
  demo: Demo,
  source,
  scenarios: [
    { id: "data", title: "完整语义表格", description: "Caption、列头、行头、Body 与 Footer 使用固定数据。" },
    { id: "selected", title: "选中行", description: "通过 TableRow 的 data-state=selected 呈现当前行。" },
    { id: "empty", title: "空态", description: "TableEmpty 的 colspan 覆盖全部列。" },
    { id: "overflow", title: "横向溢出", description: "可聚焦、可命名的滚动 region 保留完整表格语义。" },
  ],
  api: [
    {
      name: "default",
      kind: "slot",
      description: "Table 及 Header、Body、Row、Head、Cell、Caption、Footer、Empty 的内容组合 slot。",
    },
    {
      name: "class",
      kind: "prop",
      description: "各区域追加样式；Table 的 class 作用于内部 table，其他 attrs 作用于滚动容器。",
    },
    { name: "scope", kind: "prop", description: "TableHead 的 th scope，默认 col；行头显式使用 row。" },
    { name: "colspan", kind: "prop", description: "TableEmpty 的跨列数，默认 1。" },
    {
      name: "tabindex / role / aria-labelledby",
      kind: "prop",
      description: "Table 容器接收原生 attrs；溢出时用于可键盘滚动的命名 region。",
    },
  ],
});
