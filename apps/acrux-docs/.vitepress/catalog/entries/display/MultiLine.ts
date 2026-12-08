import { defineReferenceEntry } from "../../types";
import Demo from "./MultiLineDemo.vue";
import source from "./MultiLineDemo.vue?raw";

export default defineReferenceEntry({
  summary: "按换行符拆分文本并保留行内空白；undefined、null、空串和纯空白统一显示空值。",
  demo: Demo,
  source,
  scenarios: [
    { id: "lines", title: "多行与空白", description: "保留换行、行首空格和空行，长文本自动换行。" },
    { id: "empty", title: "全部空值形态", description: "对比 undefined、null、空串与纯空白。" },
    {
      id: "playground",
      title: "本地 playground",
      description: "在固定多行、长文本和空值之间循环，并透传自定义 class。",
    },
  ],
  api: [
    { name: "value", kind: "prop", description: "string、null 或 undefined；trim 后为空时不拆行。" },
    { name: "class / attrs", kind: "prop", description: "class 合并到外层 div，其余 attrs 透传。" },
  ],
});
