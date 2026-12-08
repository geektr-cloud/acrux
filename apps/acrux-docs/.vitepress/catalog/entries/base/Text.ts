import { defineReferenceEntry } from "../../types";
import Demo from "./TextDemo.vue";
import source from "./TextDemo.vue?raw";

export default defineReferenceEntry({
  summary: "把十四种紧凑排版变体映射为原生语义标签，并允许 as 与 class 覆盖默认标签和样式。",
  demo: Demo,
  source,
  scenarios: [
    { id: "headings", title: "标题层级", description: "h1 / h2 / h3 / h4 / section / subsection。" },
    { id: "body", title: "正文变体", description: "body / lead / large / small / muted。" },
    { id: "blocks", title: "块级与代码", description: "blockquote / list / inlineCode 的内容结构。" },
    { id: "overrides", title: "标签与样式覆盖", description: "as 覆盖映射标签，class 合并调用方样式。" },
    { id: "playground", title: "受控实验区", description: "依次切换全部 variant。" },
  ],
  api: [
    {
      name: "variant",
      kind: "prop",
      description:
        "h1、h2、h3、h4、section、subsection、body、lead、large、small、muted、blockquote、list、inlineCode；默认 body。",
    },
    { name: "as", kind: "prop", description: "可选原生 HTML 标签，优先于 variant 的默认标签。" },
    { name: "class", kind: "prop", description: "与变体类合并，可覆盖字号等样式。" },
    { name: "default", kind: "slot", description: "文本内容；list 变体应提供 li 子项。" },
  ],
});
