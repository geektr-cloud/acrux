import { defineReferenceEntry } from "../../types";
import Demo from "./CardDemo.vue";
import source from "./CardDemo.vue?raw";

export default defineReferenceEntry({
  summary: "基础 Card 结构，以七个公开组件组合头部、操作、正文与页脚。",
  demo: Demo,
  source,
  scenarios: [
    { id: "structure", title: "完整结构", description: "Header / Title / Description / Action / Content / Footer。" },
    { id: "sizes-as-child", title: "尺寸与 asChild", description: "default / sm，以及自定义 article 根元素。" },
    { id: "playground", title: "受控实验区", description: "切换尺寸并展开或收起附加正文。" },
  ],
  api: [
    { name: "Card.size", kind: "prop", description: "default、sm，默认 default；子区域通过 data-size 联动间距。" },
    {
      name: "Card.as / asChild",
      kind: "prop",
      description: "Reka PrimitiveProps 原样转发；as 默认 div，asChild 合并到唯一子元素。",
    },
    {
      name: "CardHeader / CardTitle / CardDescription / CardAction",
      kind: "slot",
      description: "头部各区域均提供默认插槽；Action 自动进入独立网格列。",
    },
    {
      name: "CardContent / CardFooter",
      kind: "slot",
      description: "正文与页脚默认插槽；Footer 存在时 Card 自动调整底部间距。",
    },
  ],
});
