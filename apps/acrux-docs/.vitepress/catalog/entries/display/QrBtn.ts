import { defineReferenceEntry } from "../../types";
import Demo from "./QrBtnDemo.vue";
import source from "./QrBtnDemo.vue?raw";

export default defineReferenceEntry({
  summary: "以图标按钮懒加载二维码模态；空值禁用，打开失败保留局部重试入口。",
  demo: Demo,
  source,
  scenarios: [
    { id: "empty", title: "空值与禁用", description: "value 为空时按钮禁用，也不会打开模态。" },
    {
      id: "modal",
      title: "打开二维码模态",
      description: "点击后生成并展示二维码；同时展示默认与 small 两种触发器。页面加载不会自动打开。",
    },
    {
      id: "open-error",
      title: "打开失败与重试",
      description: "在触发器边界注入一次确定的打开失败；点击重试后放行真实 QrBtn 打开流程。",
    },
  ],
  api: [
    { name: "value", kind: "prop", description: "二维码内容；空字符串禁用触发器。" },
    { name: "small", kind: "prop", description: "使用 icon-xs 触发器，默认 false。" },
    { name: "label / modalTitle / closeLabel", kind: "prop", description: "触发器、模态标题与关闭按钮名称。" },
    { name: "loadingText / errorText / retryLabel", kind: "prop", description: "打开中、失败与重试文案。" },
    { name: "class / attrs", kind: "prop", description: "class 合并到触发器，其他 attrs 透传到 IconBtn。" },
  ],
});
