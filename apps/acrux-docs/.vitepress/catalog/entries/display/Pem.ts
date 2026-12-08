import { defineReferenceEntry } from "../../types";
import Demo from "./PemDemo.vue";
import source from "./PemDemo.vue?raw";

export default defineReferenceEntry({
  summary: "展示 PEM 空值、展开内容与操作，并异步计算三种编码的 SHA-256 指纹。",
  demo: Demo,
  source,
  scenarios: [
    { id: "empty", title: "空值", description: "没有 PEM 时显示统一空值占位。" },
    { id: "collapsed", title: "默认折叠", description: "只显示指纹与展开按钮，正文保持隐藏。" },
    { id: "variants", title: "统一展示变体", description: "raw 与六种 Badge 变体保留多行指纹和展开动作。" },
    { id: "expanded", title: "初始展开", description: "expand 控制初始正文可见性，仍可手动收起。" },
    { id: "actions", title: "复制与下载", description: "copy 与 download 同时启用；下载文件名为 acrux-demo.pem。" },
    {
      id: "fingerprints",
      title: "三种指纹编码",
      description: "同一段固定 PEM 分别以 base64、hex 与 hex16 计算指纹。",
    },
    {
      id: "fingerprint-error",
      title: "指纹计算失败",
      description: "固定非法 Base64 正文触发可确定的解析错误，不影响展开与复制。",
    },
  ],
  api: [
    { name: "value", kind: "prop", description: "PEM 文本；空值或 null 显示 EmptyValue。" },
    {
      name: "variant",
      kind: "prop",
      description: "raw、default、secondary、destructive、outline、ghost、link；默认 raw。",
    },
    { name: "expand", kind: "prop", description: "初始及受控更新时的展开状态，默认 false。" },
    { name: "copy", kind: "prop", description: "是否显示复制按钮，默认 false。" },
    { name: "download", kind: "prop", description: "非空时显示下载按钮，并作为下载文件名。" },
    { name: "encode", kind: "prop", description: "指纹编码：base64、hex 或 hex16。" },
    {
      name: "copyLabel / copiedText / copyFailedText",
      kind: "prop",
      description: "复制按钮名称与反馈文案。",
    },
    {
      name: "downloadLabel / expandLabel / collapseLabel / fingerprintErrorText",
      kind: "prop",
      description: "下载、展开、收起及指纹错误的可访问或提示文案。",
    },
    { name: "class / attrs", kind: "prop", description: "合并根元素 class，并透传其他 HTML attrs。" },
  ],
});
