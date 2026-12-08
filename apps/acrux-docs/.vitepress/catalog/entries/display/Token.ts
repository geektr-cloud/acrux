import { defineReferenceEntry } from "../../types";
import Demo from "./TokenDemo.vue";
import source from "./TokenDemo.vue?raw";

export default defineReferenceEntry({
  summary: "按前后缀脱敏 token，提供可选复制与带进行中、失败反馈的异步轮换。",
  demo: Demo,
  source,
  scenarios: [
    { id: "empty", title: "空值", description: "空字符串显示 EmptyValue，复制按钮同时隐藏。" },
    { id: "short", title: "短值完全遮罩", description: "长度不超过前后缀之和时不泄露任何字符。" },
    { id: "normal", title: "前后缀脱敏", description: "prefix=4、suffix=4，仅保留两端用于识别。" },
    { id: "variants", title: "统一展示变体", description: "raw 与六种 Badge 变体只展示掩码，不在 title 暴露原值。" },
    { id: "copy", title: "复制开关", description: "对比默认 copy=true 与 copy=false。" },
    {
      id: "rotating",
      title: "轮换进行中",
      description: "点击轮换后 Promise 保持 pending，按钮禁用并显示 Spinner。",
    },
    {
      id: "rotate-error",
      title: "轮换失败与重试",
      description: "点击后在固定短延时内 reject，显示错误并把按钮名称切换为重试。",
    },
    {
      id: "playground",
      title: "受控实验区",
      description: "切换复制、前后缀与失败开关；成功轮换按固定序列更新 token。",
    },
  ],
  api: [
    { name: "value", kind: "prop", description: "原始 token；仅渲染脱敏值，复制仍使用完整值。" },
    {
      name: "variant",
      kind: "prop",
      description: "raw、default、secondary、destructive、outline、ghost、link；默认 raw。",
    },
    { name: "prefix / suffix", kind: "prop", description: "可见前后缀长度，默认 0 / 4；负值按 0 处理。" },
    { name: "copy", kind: "prop", description: "是否显示复制按钮，默认 true。" },
    { name: "onRotate", kind: "prop", description: "可选异步轮换函数；提供后显示轮换按钮。" },
    {
      name: "copyLabel / copiedText / copyFailedText",
      kind: "prop",
      description: "复制按钮名称与反馈文案。",
    },
    {
      name: "rotateLabel / rotatingLabel / retryLabel / rotateErrorText",
      kind: "prop",
      description: "轮换、进行中、重试及错误文案。",
    },
    { name: "class / attrs", kind: "prop", description: "合并根元素 class，并透传其他 HTML attrs。" },
  ],
});
