import { defineReferenceEntry } from "../../types";
import Demo from "./DownloadBtnDemo.vue";
import source from "./DownloadBtnDemo.vue?raw";

export default defineReferenceEntry({
  summary: "把字符串包装为指定 MIME 的 Blob，通过对象 URL 触发纯本地下载，可仅显示图标或文件名。",
  demo: Demo,
  source,
  scenarios: [
    { id: "modes", title: "图标与文件名模式", description: "对比 showFilename 与自定义 MIME、label。" },
    { id: "states", title: "禁用与空输入", description: "disabled、空 value 或空 filename 都阻止下载。" },
    { id: "playground", title: "本地下载实验区", description: "编辑内容、文件名与 MIME；只生成 Blob，不访问网络。" },
  ],
  api: [
    { name: "value", kind: "prop", description: "必填的文件文本内容；空字符串会禁用操作。" },
    { name: "filename", kind: "prop", description: "必填的下载文件名；空字符串会禁用操作。" },
    { name: "label", kind: "prop", description: "按钮的 aria-label，默认“下载”。" },
    { name: "mimeType", kind: "prop", description: "Blob MIME，默认 text/plain;charset=utf-8。" },
    { name: "showFilename", kind: "prop", description: "true 时显示下载图标与文件名文本；false 时仅显示图标。" },
    { name: "disabled", kind: "prop", description: "禁用下载，默认 false。" },
    { name: "class", kind: "prop", description: "合并到外层 span。" },
  ],
});
