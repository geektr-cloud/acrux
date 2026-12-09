import type { ApplicationGroup, ComponentGroup, ComponentManifestEntry } from "./types";

export { applicationGroups, componentGroups } from "./types";
export type { ApplicationGroup, ComponentGroup, ComponentManifestEntry } from "./types";

const entry = (
  group: ComponentGroup,
  id: string,
  title: string,
  summary: string,
  expectedConsoleErrors?: readonly string[],
  relatedGroup?: ApplicationGroup,
): ComponentManifestEntry => ({
  group,
  relatedGroup,
  id,
  title,
  summary,
  expectedConsoleErrors,
});

const primitiveEntry = (id: string, title: string, summary: string, relatedGroup: ApplicationGroup) =>
  entry("primitives", id, title, summary, undefined, relatedGroup);

export const componentManifest: ComponentManifestEntry[] = [
  entry("base", "icon", "Icon", "Lucide 图标适配、尺寸与可访问语义。"),
  entry("base", "icon-btn", "IconBtn", "具有明确可访问名称的图标按钮。"),
  entry("base", "copy-btn", "CopyBtn", "带成功、失败反馈的剪贴板操作。"),
  entry("base", "download-btn", "DownloadBtn", "把文本包装为 Blob，通过对象 URL 触发本地下载。"),
  entry("base", "empty-value", "EmptyValue", "统一且不可选择的空值占位。"),
  entry("base", "text", "Text", "保留 HTML 语义的紧凑排版变体。"),

  entry("display", "data-view", "DataView", "以定义列表呈现结构化数据。"),
  entry("display", "data-item", "DataItem", "定义列表中的标签与值条目。"),
  entry("display", "card", "Card", "带可选标题、描述与操作的紧凑卡片。"),
  entry("display", "copy-tag", "CopyTag", "可复制标签、原始文本与空值。"),
  entry("display", "link", "Link", "安全展示、访问并复制外部链接。"),
  entry("display", "route", "Route", "把路由目标交给 RouterLink，无目标时降级为文本。"),
  entry("display", "multi-line", "MultiLine", "保留换行并统一处理空白值。"),
  entry("display", "date-formatter", "DateFormatter", "预设与自定义日期格式，以及相对距离。"),
  entry("display", "pem", "Pem", "PEM 展开、复制、下载与异步指纹。"),
  entry("display", "qr-btn", "QrBtn", "懒加载二维码模态，并提供局部打开错误与重试。"),
  entry("display", "token", "Token", "脱敏 token、复制与异步轮换。"),
  entry("display", "uuid", "UUID", "完整或截短 UUID 与复制操作。"),
  entry("display", "code-block", "CodeBlock", "渐进高亮、折叠、复制与下载代码。"),
  entry("display", "disclosure", "Disclosure", "受控展开的可访问折叠区域。"),
  entry("display", "notice", "Notice", "四种语义提示、标题与操作。"),
  entry("display", "async-error", "AsyncError", "局部异步错误与明确重试动作。"),
  entry("display", "async-view", "defineAsyncView", "动态视图的加载、错误与重试边界。", [
    "固定的动态分块加载失败",
    "首次加载失败，第二次将成功",
  ]),

  entry("fields", "choice-group", "ChoiceGroup", "单选或多选组的受控值与组禁用。"),
  entry("fields", "choice-item", "ChoiceItem", "选项标签、描述、选中与独立禁用。"),
  entry("fields", "multi-line-input", "MultiLineInput", "可增删行并保持焦点的字符串数组输入。"),
  entry("fields", "text-area", "TextArea", "默认纯文本，支持内置 JSON 与自定义 codec。"),
  entry("fields", "entity-select", "EntitySelect", "带搜索、清理和异步状态的实体多选。"),
  entry("fields", "select", "Select", "可清除的单选下拉与加载、错误状态。"),

  entry("page", "page-entry", "PageEntry", "列表页的加载、错误、空态与内容外壳。"),
  entry("page", "page-detail", "PageDetail", "详情页的返回、状态与内容外壳。"),
  entry("page", "back-btn", "BackBtn", "优先返回上一页；无历史时使用 to，两者都没有则禁用。"),

  entry("actions", "form-shell", "FormShell", "校验、提交、失败与关闭意图的表单外壳。"),
  entry("actions", "removal-btn", "RemovalBtn", "删除确认、进行中、失败与成功事件。"),
  entry("actions", "confirm-popover", "ConfirmPopover", "锚定确认及 useConfirmPopover 流程。"),
  entry("actions", "form-model", "useFormModel", "异步表单模态的创建、编辑与重试。"),
  entry("actions", "stepper", "Stepper", "有门禁、可返回且焦点明确的多步流程。"),

  entry("auth", "auth-login", "AuthLogin", "用户名密码登录、第三方入口与可组合认证界面。"),
  entry("auth", "pubkey-client", "PubKeyClient", "公钥选择、本地签名命令与 detached armor 签名提交。"),

  primitiveEntry("alert", "Alert", "基础提示及标题、正文和操作布局。", "display"),
  primitiveEntry("badge", "Badge", "标签的全部语义变体。", "display"),
  primitiveEntry("button", "Button", "按钮变体、尺寸、禁用与 asChild。", "base"),
  primitiveEntry("card", "Card", "基础卡片结构、尺寸与各区域。", "display"),
  primitiveEntry("collapsible", "Collapsible", "基础受控折叠及内容区域。", "display"),
  primitiveEntry("combobox", "Combobox", "可搜索选择、空结果与禁用项。", "fields"),
  primitiveEntry("empty", "Empty", "空态的图标、文案与操作组合。", "page"),
  primitiveEntry("field", "Field", "字段方向、标签、说明、错误与分组。", "actions"),
  primitiveEntry("input", "Input", "受控输入、占位、禁用与无效状态。", "fields"),
  primitiveEntry("input-group", "InputGroup", "输入与前后缀、按钮和多行区域组合。", "fields"),
  primitiveEntry("label", "Label", "与控件显式关联的基础标签。", "fields"),
  primitiveEntry("popover", "Popover", "基础弹出层、锚点与结构化内容。", "actions"),
  primitiveEntry("select", "Select", "基础下拉结构、分组、滚动与尺寸。", "fields"),
  primitiveEntry("separator", "Separator", "水平、垂直与语义分隔。", "base"),
  primitiveEntry("skeleton", "Skeleton", "加载占位的尺寸与组合。", "page"),
  primitiveEntry("spinner", "Spinner", "加载指示与 reduced-motion 行为。", "base"),
  primitiveEntry("switch", "Switch", "开关选中、未选、禁用与尺寸。", "fields"),
  primitiveEntry("table", "Table", "语义表格、空态、页脚与横向溢出。", "display"),
  primitiveEntry("tags-input", "TagsInput", "标签输入、删除、禁用与受控值。", "fields"),
  primitiveEntry("textarea", "Textarea", "多行输入、禁用、无效与长文本。", "fields"),
];

export const componentKey = (group: ComponentGroup, id: string) => `${group}/${id}`;
export { acruxUiReleaseLine } from "./version";

export const groupLabels: Record<ComponentGroup, string> = {
  base: "Base · 行为原语",
  display: "Display · 数据呈现",
  fields: "Fields · 值编辑与选择",
  page: "Page · 页面布局与四态",
  actions: "Actions · 多步流程",
  auth: "Auth · 认证界面",
  primitives: "Primitives · 基础原语",
};
