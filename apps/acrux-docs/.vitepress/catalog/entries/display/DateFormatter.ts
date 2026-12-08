import { defineReferenceEntry } from "../../types";
import Demo from "./DateFormatterDemo.vue";
import source from "./DateFormatterDemo.vue?raw";

export default defineReferenceEntry({
  summary: "把 Date、字符串或时间戳格式化为预设或自定义日期文本；非法输入显示统一空值。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "presets",
      title: "全部格式预设",
      description: "固定输入下的 date、datetime、time、timestamp 与 distance。",
      clientOnly: true,
    },
    {
      id: "inputs",
      title: "输入类型与附加距离",
      description: "覆盖 ISO 字符串、毫秒时间戳、固定 Date、自定义 format 和 additionDistance。",
      clientOnly: true,
    },
    {
      id: "invalid",
      title: "空值与非法日期",
      description: "空串、非法字符串和 NaN 均显示 EmptyValue，不输出格式错误。",
    },
    {
      id: "playground",
      title: "本地 playground",
      description: "在固定日期上切换格式与附加距离；默认 locale 为 zhCN。",
      clientOnly: true,
    },
  ],
  api: [
    { name: "value", kind: "prop", description: "必填 Date、string 或 number；示例全部使用固定日期。" },
    {
      name: "format",
      kind: "prop",
      description: "date、datetime、time、timestamp、distance 或 date-fns 格式串；默认 datetime。",
    },
    { name: "additionDistance", kind: "prop", description: "非 distance 格式时追加带分隔线的相对距离，默认 false。" },
    { name: "locale", kind: "prop", description: "date-fns Locale，控制格式化与距离文案；默认 zhCN。" },
    { name: "class / attrs", kind: "prop", description: "class 合并到外层 span，其余 attrs 透传。" },
  ],
});
