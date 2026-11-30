import { PubKeyError } from "./errors";

/** RFC 6189 §5.1.6 的 z-base-32 alphabet。 */
const ZBASE32_ALPHABET = "ybndrfg8ejkmcpqxot1uwisza345h769";

/** 按 RFC 6189 的 5-bit 分组（MSB first）编码。 */
export const zbase32Encode = (bytes: Uint8Array): string => {
  let buffer = 0;
  let bits = 0;
  let encoded = "";

  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      encoded += ZBASE32_ALPHABET[(buffer >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) encoded += ZBASE32_ALPHABET[(buffer << (5 - bits)) & 31];
  return encoded;
};

/** WKD 只把 ASCII 大写字母转小写，非 ASCII 字符保持原样。 */
const asciiLower = (value: string): string => value.replace(/[A-Z]/g, (character) => character.toLowerCase());

export interface WkdEmail {
  /** 原始本地部分 + 小写域名，用于 UID 比较。 */
  address: string;
  /** 原始本地部分；`l` 查询参数保留其大小写。 */
  localPart: string;
  domain: string;
}

export interface WkdLookup extends WkdEmail {
  hash: string;
  advancedUrl: string;
  directUrl: string;
}

export const parseWkdEmail = (value: string): WkdEmail => {
  const email = value.trim();
  const at = email.lastIndexOf("@");
  if (at <= 0 || at === email.length - 1 || /\s/.test(email)) {
    throw new PubKeyError("invalid-source", `Invalid email for WKD lookup: ${value}`);
  }

  const localPart = email.slice(0, at);
  const domain = email.slice(at + 1).toLowerCase();
  if (/[/:?#]/.test(domain)) throw new PubKeyError("invalid-source", `Invalid WKD domain: ${domain}`);

  return { address: `${localPart}@${domain}`, localPart, domain };
};

/** `SHA1(asciiLower(local-part))` 的 z-base-32 编码，固定 32 字符。 */
export const wkdHash = async (email: string): Promise<string> => {
  const { localPart } = parseWkdEmail(email);
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(asciiLower(localPart)));
  return zbase32Encode(new Uint8Array(digest));
};

/**
 * 生成 advanced 与 direct 两个规范 URL。advanced 优先；`l` 参数保留原始
 * local-part 并做 percent escaping。
 */
export const wkdUrls = async (email: string): Promise<WkdLookup> => {
  const parsed = parseWkdEmail(email);
  const hash = await wkdHash(parsed.address);
  const localPart = encodeURIComponent(parsed.localPart);

  return {
    ...parsed,
    hash,
    advancedUrl: `https://openpgpkey.${parsed.domain}/.well-known/openpgpkey/${parsed.domain}/hu/${hash}?l=${localPart}`,
    directUrl: `https://${parsed.domain}/.well-known/openpgpkey/hu/${hash}?l=${localPart}`,
  };
};
