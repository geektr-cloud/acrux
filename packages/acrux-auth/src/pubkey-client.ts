import type { ResolvedPubKey } from "./pubkey-types";

/**
 * POSIX shell 单引号转义。单引号内不解释任何元字符，
 * 因此只需把 `'` 拆成 `'` + `\'` + `'` 三段拼接。
 */
export const shellEscape = (value: string): string => `'${value.replaceAll("'", "'\\''")}'`;

/**
 * 指纹比较用的规范化：去掉所有空白并转大写。
 * 只用于匹配，不改变调用方展示或存储的原始值。
 */
export const normalizeFingerprint = (value: string): string => value.replace(/\s+/g, "").toUpperCase();

/**
 * 展示用的 Long Key ID：RFC 9580 规定 v6（64 位 hex）取 fingerprint 的前 16 位，
 * v4（40 位 hex）及非标准长度取后 16 位。结果大写并按每 4 位一组用普通空格分隔，
 * 例如 `0123 4567 89AB CDEF`。
 *
 * 只用于展示；身份匹配、`v-model`、命令与验签仍传完整 fingerprint。
 * 空或纯空白输入返回空字符串。
 */
export const formatPubKeyLongKeyId = (value: string): string => {
  const normalized = normalizeFingerprint(value);
  if (normalized.length === 0) return "";
  const keyId = normalized.length === 64 ? normalized.slice(0, 16) : normalized.slice(-16);
  return keyId.replace(/(.{4})(?=.)/g, "$1 ");
};

/** 签名命令使用的 shell 形态。 */
export type PubKeyShell = "unix" | "powershell";

/** `PubKeyClient` 的布局形态：独立页面或大模态。 */
export type PubKeyClientVariant = "page" | "modal";

export interface PubKeySignCommandOptions {
  /** 被签名原文；按字节原样传给 shell，不做 trim 或补换行。 */
  message: string;
  /** 签名用的 primary key fingerprint。 */
  fingerprint: string;
}

/**
 * 生成 detach-sign 命令。不追加 `!`，让 gpg 按默认规则为所选 primary key
 * 自动挑选签名 subkey；也不带 `--output`，签名写到 stdout 由调用方保存。
 *
 * 普通文本沿用 `echo -n`（各 shell 对 leading `-` 与反斜杠的处理不一致，
 * 这两类消息改用 `printf '%s'`：格式串不含转义，参数按字节输出且不补换行）。
 *
 * 空 message 无法生成有意义的命令，直接抛错而不是产出 `echo -n ''`
 * 这种容易让人以为签了别的内容的提示。
 */
export const createPubKeySignCommand = ({ message, fingerprint }: PubKeySignCommandOptions): string => {
  if (message.length === 0) throw new RangeError("message must not be empty");
  const key = normalizeFingerprint(fingerprint);
  if (key.length === 0) throw new RangeError("fingerprint must not be empty");

  // `echo -n -foo` 会被当成选项或输出空行，`echo -n 'a\nb'` 在不同 shell 里
  // 是否展开反斜杠也不一致，因此这两类消息只能走 printf。
  const producer =
    message.startsWith("-") || message.includes("\\")
      ? `printf '%s' ${shellEscape(message)}`
      : `echo -n ${shellEscape(message)}`;

  return `${producer} | gpg --local-user ${shellEscape(key)} --detach-sign --armor`;
};

/**
 * PowerShell 单引号转义。单引号字符串内不展开 `$`、反引号或变量，
 * 只需把 `'` 写成 `''`。
 */
export const powershellEscape = (value: string): string => `'${value.replaceAll("'", "''")}'`;

/**
 * 生成 PowerShell 的 detach-sign 命令。不能沿用 `echo ... | gpg`：
 * PowerShell 的管道会补 CRLF，Windows PowerShell 5 还会加 BOM，gpg 会签错字节。
 * 因此先把原文按无 BOM UTF-8 写入临时文件，gpg 直接签该文件，再删除临时文件。
 *
 * message 不补换行，换行等字符原样留在单引号字符串里；fingerprint 规范化后
 * 同样按 PowerShell 单引号规则转义。
 */
export const createPowerShellSignCommand = ({ message, fingerprint }: PubKeySignCommandOptions): string => {
  if (message.length === 0) throw new RangeError("message must not be empty");
  const key = normalizeFingerprint(fingerprint);
  if (key.length === 0) throw new RangeError("fingerprint must not be empty");

  return `$m=${powershellEscape(message)}; $f=[IO.Path]::GetTempFileName(); [IO.File]::WriteAllText($f,$m,[Text.UTF8Encoding]::new($false)); gpg --local-user ${powershellEscape(key)} --detach-sign --armor --output - $f; Remove-Item $f`;
};

/**
 * 按 userAgent 选择默认命令 tab：Windows → `powershell`，其他 → `unix`。
 * 不传或非字符串（SSR / Node 没有 navigator）时安全回退到 `unix`。
 */
export const detectPreferredShell = (userAgent?: string | null): PubKeyShell =>
  typeof userAgent === "string" && /windows/i.test(userAgent) ? "powershell" : "unix";

export interface PubKeyClientProps {
  /** 被签名原文；只用于生成命令和展示，不会被执行或求值。 */
  message: string;
  /** 已解析的公钥，调用方保证 fingerprint 完整且唯一。 */
  publicKeys: ResolvedPubKey[];
  /** v-model:fingerprint；空值时自动落到第一个公钥。 */
  fingerprint?: string;
  /** 准备阶段折叠时追加的调用方摘要，例如用户名与 Passkey 状态。 */
  contentSummary?: string;
  loading?: boolean;
  disabled?: boolean;
  /** 表单 name / id 前缀，默认 `pubkey`。 */
  name?: string;
  submitLabel?: string;
  loadingLabel?: string;
  /**
   * 布局形态：`page` 用于独立 URL 的整页拦截，`modal` 用于大模态内的签名动作。
   * 默认 `modal`。两种形态共享同一套插槽与提交行为，仅外层布局和滚动方式不同。
   */
  variant?: PubKeyClientVariant;
  /** 使用粗俗的 shell tab 文案（`Normal Shell` / `Fucking PowerShell`），默认 `false`。 */
  vulgar?: boolean;
}

export interface PubKeyClientSubmitPayload {
  fingerprint: string;
  signature: string;
}

export interface PubKeyClientCommandSlotProps {
  /** 无内容或无公钥时为 `null`，不会产出残缺命令。 */
  command: string | null;
}

export interface PubKeyClientKeySlotProps {
  publicKey: ResolvedPubKey;
  fingerprint: string;
}

export interface PubKeyClientDefaultSlotProps {
  publicKey: ResolvedPubKey | null;
  fingerprint: string;
  command: string | null;
  disabled: boolean;
  loading: boolean;
}

export interface PubKeyClientActionSlotProps {
  disabled: boolean;
  loading: boolean;
}

export interface PubKeyClientErrorSlotProps {
  message: string;
}

export interface PubKeyClientSlots {
  /** 签名流程说明；page 可用作全宽页面标题。 */
  guide?: (props: PubKeyClientCommandSlotProps) => unknown;
  /** 两种 variant 都在三阶段表单之后追加全宽内容；名称为兼容保留。 */
  "page-aside"?: () => unknown;
  /** 所选公钥的详情；默认展示 fingerprint 与折叠的 armored key。 */
  key?: (props: PubKeyClientKeySlotProps) => unknown;
  /**
   * 准备阶段的公钥选择之后追加的自定义表单字段，例如 username / Passkey。
   * 与其它准备字段位于同一无内部分卡区域。
   */
  default?: (props: PubKeyClientDefaultSlotProps) => unknown;
  /** 命令展示；默认 `CodeBlock` 只读纯文本，不执行。 */
  command?: (props: PubKeyClientCommandSlotProps) => unknown;
  /**
   * 提交按钮内部内容，fallback 为 `submitLabel` / `loadingLabel`。
   * 原生 submit button 始终保留，不会因为覆盖本插槽而丢失提交语义。
   */
  button?: (props: PubKeyClientActionSlotProps) => unknown;
  /** 整个动作区（包住原生 submit button）；需要完全替换按钮时才用。 */
  actions?: (props: PubKeyClientActionSlotProps) => unknown;
  /** 校验错误；默认纯文本 `role="alert"`。 */
  error?: (props: PubKeyClientErrorSlotProps) => unknown;
}

export interface PubKeyClientEmits {
  "update:fingerprint": [fingerprint: string];
  /** 选择变化（含初始）时给出完整公钥，方便调用方同步 username 候选。 */
  select: [publicKey: ResolvedPubKey | null];
  submit: [payload: PubKeyClientSubmitPayload];
}
