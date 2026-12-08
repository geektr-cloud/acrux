import { defineReferenceEntry } from "../../types";
import Demo from "./DisclosureDemo.vue";
import source from "./DisclosureDemo.vue?raw";

export default defineReferenceEntry({
  summary: "基于 Collapsible 的紧凑折叠区域，支持 v-model:open 与任意默认插槽内容。",
  demo: Demo,
  source,
  scenarios: [
    { id: "closed", title: "默认关闭", description: "trigger 使用 aria-expanded=false，内容初始隐藏。" },
    { id: "open", title: "受控展开", description: "v-model:open 同步当前状态，也可点击 trigger 收起。" },
    { id: "slots", title: "默认插槽", description: "插槽可包含多段结构化内容，不限于纯文本。" },
  ],
  api: [
    { name: "summary", kind: "prop", description: "必填的折叠触发器文本。" },
    { name: "open", kind: "model", description: "布尔展开状态，支持 v-model:open，默认 false。" },
    { name: "default", kind: "slot", description: "折叠区域中的任意内容。" },
    { name: "class / attrs", kind: "prop", description: "class 合并到根元素，其他 attrs 透传到 Collapsible。" },
  ],
});
