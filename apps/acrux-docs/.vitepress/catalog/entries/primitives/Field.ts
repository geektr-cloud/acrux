import { defineReferenceEntry } from "../../types";
import Demo from "./FieldDemo.vue";
import source from "./FieldDemo.vue?raw";

export default defineReferenceEntry({
  summary: "字段布局系统，覆盖三种方向、语义分组、说明、错误、分隔与禁用状态。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "orientations",
      title: "三种方向",
      description: "vertical / horizontal / responsive，标签均由 useId 显式关联。",
    },
    { id: "structure", title: "分组与分隔", description: "FieldSet / Legend / Group / Title / Content / Separator。" },
    { id: "states", title: "说明与错误", description: "默认及自定义 FieldError、errors 去重、禁用字段。" },
    { id: "playground", title: "受控实验区", description: "控制方向、说明与错误状态。" },
  ],
  api: [
    { name: "Field.orientation", kind: "prop", description: "vertical、horizontal、responsive，默认 vertical。" },
    {
      name: "FieldLegend.variant",
      kind: "prop",
      description: "legend、label，默认 legend；FieldSet 使用原生 fieldset / legend。",
    },
    {
      name: "FieldError.errors",
      kind: "prop",
      description: "接受字符串或含 message 的对象数组，去重后渲染单条或列表；默认插槽优先。",
    },
    {
      name: "FieldLabel.for",
      kind: "prop",
      description: "经 Label 转发到原生 label；示例使用 useId 关联控件，并以 aria-describedby 关联说明和错误。",
    },
    {
      name: "default",
      kind: "slot",
      description:
        "Field、Group、Set、Content、Title、Description、Separator 等均提供默认插槽；Separator 有内容时显示居中文字。",
    },
  ],
});
