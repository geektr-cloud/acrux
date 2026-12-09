import { defineReferenceEntry } from "../../types";
import Demo from "./PubKeyClientDemo.vue";
import source from "./PubKeyClientDemo.vue?raw";

export default defineReferenceEntry({
  summary: "以三阶段流程展示公钥、生成 Unix-like 或 PowerShell 签名命令，并收集本地生成的 armored 签名。",
  demo: Demo,
  source,
  scenarios: [
    {
      id: "empty",
      title: "空公钥与空内容",
      description: "publicKeys=[] 且 message 为空时停留准备阶段，显示无公钥提示，不生成残缺命令。",
    },
    {
      id: "workflow",
      title: "三阶段推进、返回与 submit",
      description:
        "从 sign 返回 prepare，再前进到 submit；粘贴固定签名后只在 output 记录 { fingerprint, signature }，并展示 guide/default/page-aside slots。",
    },
    {
      id: "shell",
      title: "Shell 切换与字节保留",
      description: "在 Unix-like Shell 与 PowerShell tab 间切换；固定引号、美元符号和反斜杠用于展示转义。",
      clientOnly: true,
    },
    {
      id: "reset",
      title: "message 变化重置签名",
      description: "输入旧签名后点击外部按钮更换 message；组件清空旧签名、错误与后续解锁，回到 sign 阶段。",
    },
    {
      id: "variants",
      title: "page 与 modal",
      description: "同一固定公钥和 message 分别使用整页 page 布局与滚动 modal 布局，流程契约保持一致。",
    },
    {
      id: "busy",
      title: "loading 与 disabled",
      description: "两个实例分别设置 loading=true 和 disabled=true；表单 aria-busy，继续及准备阶段操作禁用。",
    },
  ],
  api: [
    {
      name: "message",
      kind: "prop",
      description: "必填待签名原文；只用于展示和生成命令，不执行、不求值，也不自动补换行。",
    },
    {
      name: "publicKeys",
      kind: "prop",
      description:
        "必填 ResolvedPubKey[]；每项含完整 fingerprint、armoredKey、suggested_usernames，调用方负责解析与唯一性。",
    },
    {
      name: "v-model:fingerprint",
      kind: "model",
      description: "选中的 primary fingerprint；空值自动落到首把公钥，非空但不匹配时 selectedKey=null 并显示选择错误。",
    },
    {
      name: "contentSummary",
      kind: "prop",
      description: "准备阶段摘要的调用方附加部分，与公钥 Long Key ID 用间隔点连接。",
    },
    {
      name: "loading / disabled",
      kind: "prop",
      description: "任一 true 都构成 busy：禁用选择、复制、继续、签名输入和提交，并设置表单 aria-busy。",
    },
    { name: "name", kind: "prop", description: "隐藏 fingerprint、签名 textarea 的 name 及各 id 前缀，默认 pubkey。" },
    {
      name: "submitLabel / loadingLabel",
      kind: "prop",
      description: "默认提交按钮的空闲与 loading 文案，默认“验证签名”/“验证中…”。",
    },
    {
      name: "variant",
      kind: "prop",
      description: "page 使用整页宽度和页面滚动；modal 使用 Card 与最高 85vh 的内部滚动，默认 modal。",
    },
    {
      name: "vulgar",
      kind: "prop",
      description: "true 时 Shell tab 改用 Normal Shell / Fucking PowerShell 文案，默认 false。",
    },
    {
      name: "update:fingerprint",
      kind: "event",
      description: "模型选择变化时发出 fingerprint；命中公钥后模型收敛为该公钥的原始完整 fingerprint。",
    },
    {
      name: "select",
      kind: "event",
      description: "选择变化及挂载时发出完整 ResolvedPubKey；无匹配公钥时发出 null，便于同步用户名候选。",
    },
    {
      name: "submit",
      kind: "event",
      description: "仅在 submit 阶段、非 busy 且签名非空时发出 { fingerprint, signature }；不会验证签名或发送请求。",
    },
    {
      name: "guide",
      kind: "slot",
      description: "替换流程说明，作用域 { command }；page variant 中位于 page-header。",
    },
    { name: "page-aside", kind: "slot", description: "在三阶段 form 后追加全宽内容；两种 variant 都可使用。" },
    {
      name: "key",
      kind: "slot",
      description: "替换所选公钥详情，作用域 { publicKey, fingerprint }；默认展示完整 fingerprint 与折叠 armored key。",
    },
    {
      name: "default",
      kind: "slot",
      description: "准备阶段公钥选择后的自定义字段，作用域 { publicKey, fingerprint, command, disabled, loading }。",
    },
    {
      name: "command",
      kind: "slot",
      description: "替换签名命令展示，作用域 { command }；无有效公钥或空 message 时 command=null。",
    },
    {
      name: "button / actions",
      kind: "slot",
      description: "button 只替换原生 submit 按钮内容；actions 替换整个动作区。两者作用域均为 { disabled, loading }。",
    },
    {
      name: "error",
      kind: "slot",
      description: "替换提交校验错误内容，作用域 { message }；默认 role=alert 与焦点管理保留。",
    },
    {
      name: "createPubKeySignCommand({ message, fingerprint })",
      kind: "function",
      description:
        "返回 Unix-like detach-sign 命令；普通文本用 echo -n，leading dash 或反斜杠改用 printf。空输入抛 RangeError。",
    },
    {
      name: "createPowerShellSignCommand({ message, fingerprint })",
      kind: "function",
      description:
        "返回 PowerShell detach-sign 命令；先写无 BOM UTF-8 临时文件以避免管道改变字节。空输入抛 RangeError。",
    },
    {
      name: "shellEscape(value)",
      kind: "function",
      description: "按 POSIX shell 单引号规则转义任意文本，嵌入的单引号拆段处理。",
    },
    {
      name: "powershellEscape(value)",
      kind: "function",
      description: "按 PowerShell 单引号字符串规则转义文本，把嵌入单引号写成两个单引号。",
    },
    {
      name: "normalizeFingerprint(value)",
      kind: "function",
      description: "移除所有空白并转为大写，仅用于匹配和命令，不修改调用方原始值。",
    },
    {
      name: "formatPubKeyLongKeyId(value)",
      kind: "function",
      description:
        "返回四位一组的大写 Long Key ID；64 位 v6 fingerprint 取前 16 位，其余长度取后 16 位，空值返回空串。",
    },
    {
      name: "detectPreferredShell(userAgent?)",
      kind: "function",
      description: "Windows userAgent 返回 powershell，其他、空值或非字符串返回 unix；用于挂载后的默认 tab。",
    },
    {
      name: "PubKeySignCommandOptions",
      kind: "option",
      description: "两个命令 helper 的输入对象：{ message: string, fingerprint: string }。",
    },
    { name: "class / attrs", kind: "attr", description: "透传到 data-slot=pubkey-client 的根元素。" },
  ],
});
