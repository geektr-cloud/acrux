import * as openpgp from "openpgp";
import type { ResolvedPubKey } from "../../pubkey-types";
import { PubKeyError } from "./errors";

/** 去掉所有空白并转大写；OpenPGP 的 fingerprint 与 key ID 都按此形式比较。 */
export const normalizeFingerprint = (value: string): string => value.replace(/\s+/g, "").toUpperCase();

const HEX = /^[0-9A-F]+$/;

/** 校验并规范化完整 fingerprint；非法输入直接抛明确错误。 */
export const normalizeFullFingerprint = (value: string): string => {
  const normalized = normalizeFingerprint(value);
  if (!(normalized.length === 40 || normalized.length === 64) || !HEX.test(normalized)) {
    throw new PubKeyError("invalid-input", `Invalid OpenPGP fingerprint: ${value}`);
  }
  return normalized;
};

/** key ID 只接受 16 位 long ID 或完整 40/64 位 fingerprint；去掉可选的 `0x` 前缀。 */
export const normalizeKeyId = (value: string): string => {
  const normalized = normalizeFingerprint(value).replace(/^0X/, "");
  if (![16, 40, 64].includes(normalized.length) || !HEX.test(normalized)) {
    throw new PubKeyError("invalid-input", `Invalid OpenPGP key ID: ${value}`);
  }
  return normalized;
};

export const isFullFingerprint = (value: string): boolean => value.length === 40 || value.length === 64;

/** 判断一段文本是否至少包含一个 PGP PUBLIC KEY BLOCK。 */
export const containsPublicKeyArmor = (value: string): boolean =>
  value.includes("-----BEGIN PGP PUBLIC KEY BLOCK-----");

const parseArmoredKeys = async (armoredKeys: string): Promise<openpgp.Key[]> => {
  const blocks = [
    ...armoredKeys.matchAll(/-----BEGIN PGP PUBLIC KEY BLOCK-----[\s\S]*?-----END PGP PUBLIC KEY BLOCK-----/g),
  ].map((match) => match[0]);
  if (blocks.length === 0) {
    throw new PubKeyError("parse-failed", "No armored OpenPGP public key block found");
  }

  try {
    const keys: openpgp.Key[] = [];
    for (const block of blocks) {
      keys.push(...(await openpgp.readKeys({ armoredKeys: block })));
    }
    return keys;
  } catch (cause) {
    throw new PubKeyError("parse-failed", "Failed to parse armored OpenPGP public key", { cause });
  }
};

const parseBinaryKeys = async (binaryKeys: Uint8Array): Promise<openpgp.Key[]> => {
  try {
    return await openpgp.readKeys({ binaryKeys });
  } catch (cause) {
    throw new PubKeyError("parse-failed", "Failed to parse binary OpenPGP public key", { cause });
  }
};

const assertPublicKeys = (keys: openpgp.Key[]): openpgp.Key[] => {
  if (keys.length === 0) throw new PubKeyError("no-key", "No OpenPGP public key found");
  if (keys.some((key) => key.isPrivate())) {
    throw new PubKeyError("invalid-input", "Expected an OpenPGP public key, got a private key");
  }
  return keys;
};

export const parsePublicKeyInput = async (input: string | Uint8Array): Promise<openpgp.Key[]> =>
  assertPublicKeys(typeof input === "string" ? await parseArmoredKeys(input) : await parseBinaryKeys(input));

const decoder = new TextDecoder();

const isArmoredBody = (body: Uint8Array): boolean =>
  containsPublicKeyArmor(decoder.decode(body.subarray(0, 256)).trimStart());

/** GitHub 对未上传 GPG key 的账号返回带明确 Note 的空 armor 占位。 */
const NO_KEY_PLACEHOLDER = /Note:\s*This user hasn't uploaded any GPG keys\./i;

/** 远程响应可能是 armored 或 binary；空响应与明确占位明确报 no-key。 */
export const parsePublicKeyBody = async (body: Uint8Array): Promise<openpgp.Key[]> => {
  if (body.byteLength === 0) throw new PubKeyError("no-key", "Empty OpenPGP key response");
  if (isArmoredBody(body)) {
    const text = decoder.decode(body);
    if (NO_KEY_PLACEHOLDER.test(text)) {
      throw new PubKeyError("no-key", "OpenPGP key response is an explicit no-key placeholder");
    }
    return parsePublicKeyInput(text);
  }
  return parsePublicKeyInput(body);
};

const asciiLower = (value: string): string => value.replace(/[A-Z]/g, (character) => character.toLowerCase());

const emailLocalPart = (email: string | undefined): string | undefined => {
  if (!email) return undefined;
  const at = email.lastIndexOf("@");
  return at > 0 ? email.slice(0, at) : undefined;
};

export interface PubKeySuggestionOptions {
  /** 仅汇总该 email 对应 UID 的 local-part / name（WKD 用）。 */
  email?: string;
}

/**
 * 汇总 UID 的 email local-part 与 name；来源账号（github/gitlab）作为额外候选。
 * 每个 UID 内 local-part 在前、name 在后，UID 之间保持原始顺序。
 * 传入 email 时只取匹配该地址的 UID。按小写去重，保留第一次出现的顺序。
 */
export const collectSuggestedUsernames = (
  key: openpgp.Key,
  extra: readonly string[] = [],
  options: PubKeySuggestionOptions = {},
): string[] => {
  const seen = new Set<string>();
  const usernames: string[] = [];
  const expectedEmail = options.email?.trim().toLowerCase();
  const add = (value: string | undefined): void => {
    const trimmed = value?.trim();
    if (!trimmed) return;
    const canonical = asciiLower(trimmed);
    if (seen.has(canonical)) return;
    seen.add(canonical);
    usernames.push(trimmed);
  };

  for (const user of key.users) {
    const userID = user.userID;
    if (!userID) continue;
    if (expectedEmail && userID.email?.trim().toLowerCase() !== expectedEmail) continue;
    add(emailLocalPart(userID.email));
    add(userID.name);
  }
  for (const name of extra) add(name);

  return usernames;
};

export const resolvedPubKeyFromKey = (
  key: openpgp.Key,
  extra: readonly string[] = [],
  options: PubKeySuggestionOptions = {},
): ResolvedPubKey => ({
  fingerprint: normalizeFingerprint(key.getFingerprint()),
  armoredKey: key.armor(),
  suggested_usernames: collectSuggestedUsernames(key, extra, options),
});

export const keyHasEmail = (key: openpgp.Key, email: string): boolean => {
  const expected = email.trim().toLowerCase();
  return key.users.some((user) => user.userID?.email?.trim().toLowerCase() === expected);
};

/**
 * fingerprint 精确匹配 primary 或任一 subkey；16 位 long ID 按 RFC 9580 匹配：
 * v6（64 位 hex）fingerprint 取前 16 位，v4（40 位 hex）取后 16 位。
 * 8 位短 ID 已在 normalizeKeyId 阶段拒绝。
 */
export const keyMatchesKeyId = (key: openpgp.Key, keyId: string): boolean => {
  const fingerprints = [key, ...key.getSubkeys()].map((candidate) => normalizeFingerprint(candidate.getFingerprint()));
  return fingerprints.some((fingerprint) => {
    if (isFullFingerprint(keyId)) return fingerprint === keyId;
    return fingerprint.length === 64 ? fingerprint.startsWith(keyId) : fingerprint.endsWith(keyId);
  });
};
