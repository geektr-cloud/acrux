const MAX_NEXT_CHARACTERS = 256;

const hasControlCharacter = (value: string): boolean => {
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
};

/**
 * 只允许单 `/` 开头的站内路径。拒绝协议相对 URL、反斜杠与控制字符，
 * 避免 `next` 变成开放重定向。非法值一律回到 `/`。
 *
 * 上限按 Unicode 字符数（code point）计算，防止中文等字符撑大签名 cookie。
 */
export const sanitizeNext = (value: string | null | undefined): string => {
  if (!value || [...value].length > MAX_NEXT_CHARACTERS) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.includes("\\") || hasControlCharacter(value)) return "/";
  return value;
};
