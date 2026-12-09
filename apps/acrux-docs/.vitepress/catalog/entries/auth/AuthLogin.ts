import { defineReferenceEntry } from "../../types";
import Demo from "./AuthLoginDemo.vue";
import source from "./AuthLoginDemo.vue?raw";

export default defineReferenceEntry({
  summary: "组合用户名密码表单、第三方登录入口与局部插槽；认证请求和跳转仍由调用方负责。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "submit",
      title: "受控输入与 submit payload",
      description: "编辑固定本地凭据并提交；output 只显示事件 payload，不发送认证请求。",
    },
    {
      id: "loading",
      title: "loading",
      description: "loading=true 显示 loadingLabel，禁用两个输入与提交按钮，并设置表单 aria-busy。",
    },
    {
      id: "disabled",
      title: "disabled",
      description: "disabled=true 保留原提交文案，同时禁用输入与提交，外部业务可据此串行化其他登录方式。",
    },
    {
      id: "error",
      title: "外部错误",
      description: "固定 error 由 role=alert 区域呈现，两个输入关联错误描述并标记 aria-invalid。",
    },
    {
      id: "providers",
      title: "providers 与 provider slot",
      description: "固定 provider 只包含 id、label、href；自定义 provider slot 保留本地页内链接，footer 追加说明。",
    },
    {
      id: "slots",
      title: "代表性结构插槽",
      description: "覆盖 title、description、before-form、userpass-actions 与 footer；自定义动作仍使用原生 submit。",
    },
  ],
  api: [
    { name: "v-model:username", kind: "model", description: "用户名字符串，默认空串；submit 原样返回当前值。" },
    {
      name: "v-model:password",
      kind: "model",
      description: "密码字符串，默认空串；输入使用 current-password 自动填充语义。",
    },
    {
      name: "loading / disabled",
      kind: "prop",
      description: "任一 true 都构成 busy：禁用字段和提交并设置 aria-busy；loading 还切换为 loadingLabel。",
    },
    {
      name: "error",
      kind: "prop",
      description: "可空错误文本；非空时显示并聚焦 alert，字段通过 aria-describedby 关联同一错误。",
    },
    { name: "title / description", kind: "prop", description: "头部标题与说明；description 空串时不渲染说明。" },
    {
      name: "usernameLabel / passwordLabel",
      kind: "prop",
      description: "两个默认字段的可见标签，分别关联 username 与 password 输入。",
    },
    {
      name: "submitLabel / loadingLabel",
      kind: "prop",
      description: "默认提交按钮的空闲与 loading 文案，默认“登录”/“登录中…”。",
    },
    {
      name: "providersLabel / separatorLabel",
      kind: "prop",
      description: "第三方 provider section 的可访问名称与分隔线文案。",
    },
    { name: "name", kind: "prop", description: "字段 name 与 id 前缀，默认 auth；组件内部再用 useId 保证实例唯一。" },
    {
      name: "providers",
      kind: "prop",
      description: "AuthLoginProvider[]，每项为 { id, label, href }；空数组隐藏整个第三方区域，不接受 secret。",
    },
    {
      name: "submit",
      kind: "event",
      description: "有效且非 busy 时发出 { username, password }；缺任一字段或 busy 时不发出，同 tick 内防重复。",
    },
    { name: "before / after", kind: "slot", description: "分别在整张登录 Card 前后追加内容。" },
    {
      name: "header / title / description",
      kind: "slot",
      description: "header 替换整个头部；title 与 description 只替换各自 fallback 内容。",
    },
    {
      name: "error",
      kind: "slot",
      description: "自定义错误内容，作用域 { message }；外层 role=alert 与焦点行为保留。",
    },
    {
      name: "username / password",
      kind: "slot",
      description:
        "替换对应字段，作用域 { id, fieldName, value, setValue, disabled, invalid }；setValue 写回各自 model。",
    },
    {
      name: "userpass",
      kind: "slot",
      description: "在密码字段与默认提交动作之间插入内容，作用域 { loading, disabled }；默认无内容。",
    },
    {
      name: "userpass-actions",
      kind: "slot",
      description: "替换默认提交动作区，作用域 { loading, disabled }；调用方需保留原生 submit 才能触发表单提交。",
    },
    { name: "before-form / after-form", kind: "slot", description: "分别在用户密码 form 前后追加内容。" },
    { name: "separator", kind: "slot", description: "替换 provider 列表前的分隔线；仅 providers 非空时挂载。" },
    {
      name: "providers / provider",
      kind: "slot",
      description: "providers 替换整个 provider 列表；provider 替换单项，作用域 { provider, index }。",
    },
    { name: "footer", kind: "slot", description: "在 Card 内、provider 区域之后追加内容。" },
    { name: "class / attrs", kind: "attr", description: "透传到 data-slot=auth-login 的根元素。" },
  ],
});
