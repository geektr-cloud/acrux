/**
 * OpenPGP 授权 Passkey 的 proof message 契约。
 * 此模块必须保持 client-safe：不导入 OpenPGP、Hono、Worker 或 Node API。
 */

/** 消息时间戳允许的最大回溯窗口。 */
export const PUBKEY_PROOF_MAX_AGE_MS = 5 * 60_000;
/** 消息时间戳允许的最大未来偏移。 */
export const PUBKEY_PROOF_MAX_FUTURE_MS = 60_000;
export const PUBKEY_PROOF_MESSAGE_MAX_LENGTH = 8192;
export const PUBKEY_PROOF_USERNAME_MAX_LENGTH = 256;
/** WebAuthn 允许 credential id 最多 1023 字节，base64url 后约 1364 字符。 */
export const PUBKEY_PROOF_CREDENTIAL_ID_MAX_LENGTH = 2048;
export const PUBKEY_PROOF_CREDENTIAL_PUBLIC_KEY_MAX_LENGTH = 4096;

/**
 * canonical UUIDv7：固定连字符位置、version 7、RFC 4122 variant。
 * 大小写不敏感，但要求完整的 8-4-4-4-12 形式。
 */
const UUID_V7_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface PubKeyProofCredential {
  id: string;
  public_key: string;
}

/** legacy proof 绑定 username；credential-only proof 只绑定 credential。 */
export type PubKeyProofMode = "username" | "credential-only";

export interface ParsedPubKeyProofMessage {
  uuid: string;
  username: string;
  /** UUIDv7 内嵌的 48 bit 毫秒时间戳。 */
  timestamp: number;
}

/** credential-only proof 不包含也不返回 username。 */
export interface ParsedPubKeyCredentialProofMessage {
  uuid: string;
  /** UUIDv7 内嵌的 48 bit 毫秒时间戳。 */
  timestamp: number;
}

export type PubKeyProofErrorCode = "invalid-message" | "credential-mismatch" | "outside-time-window";

/** 纯业务错误；HTTP 状态由调用方决定。 */
export class PubKeyProofError extends Error {
  readonly code: PubKeyProofErrorCode;

  constructor(code: PubKeyProofErrorCode) {
    super("Invalid proof");
    this.name = "PubKeyProofError";
    this.code = code;
  }
}

const fail = (code: PubKeyProofErrorCode): never => {
  throw new PubKeyProofError(code);
};

const parseUuidTimestamp = (uuid: string): number => {
  if (!UUID_V7_PATTERN.test(uuid)) return fail("invalid-message");
  return Number.parseInt(uuid.slice(0, 8) + uuid.slice(9, 13), 16);
};

const assertCredential = (credential: PubKeyProofCredential): void => {
  if (
    credential.id.length === 0 ||
    credential.id.length > PUBKEY_PROOF_CREDENTIAL_ID_MAX_LENGTH ||
    credential.public_key.length === 0 ||
    credential.public_key.length > PUBKEY_PROOF_CREDENTIAL_PUBLIC_KEY_MAX_LENGTH
  ) {
    fail("invalid-message");
  }
};

const assertUsername = (username: string): void => {
  if (username.trim() === "" || username.length > PUBKEY_PROOF_USERNAME_MAX_LENGTH) fail("invalid-message");
};

const assertMessage = (message: string): void => {
  if (
    message.length === 0 ||
    message.length > PUBKEY_PROOF_MESSAGE_MAX_LENGTH ||
    message.includes("\n") ||
    message.includes("\r")
  ) {
    fail("invalid-message");
  }
};

/**
 * 组成 `${uuidv7}:${username}:${credential.id}:${credential.public_key}`。
 * UUID 由 app 生成；这里校验结构与长度，不自行生成 UUID 或读取时钟。
 */
export const buildPubKeyProofMessage = (uuid: string, username: string, credential: PubKeyProofCredential): string => {
  parseUuidTimestamp(uuid);
  assertUsername(username);
  assertCredential(credential);

  const message = `${uuid}:${username}:${credential.id}:${credential.public_key}`;
  assertMessage(message);
  return message;
};

interface LeadingProofFields {
  uuid: string;
  timestamp: number;
  remainder: string;
}

/** 校验第一段 canonical UUIDv7 与时间窗，返回剩余待匹配内容。 */
const parseLeadingProofFields = (message: string, now: number): LeadingProofFields => {
  const separator = message.indexOf(":");
  if (separator <= 0) fail("invalid-message");

  const uuid = message.slice(0, separator);
  const timestamp = parseUuidTimestamp(uuid);
  if (timestamp < now - PUBKEY_PROOF_MAX_AGE_MS || timestamp > now + PUBKEY_PROOF_MAX_FUTURE_MS) {
    fail("outside-time-window");
  }

  return { uuid, timestamp, remainder: message.slice(separator + 1) };
};

/**
 * 解析并校验 legacy proof message。username 可能含冒号，因此先用第一个冒号切出
 * UUID，再用固定 credential 后缀反推 username。默认以 Date.now() 判断 5 分钟回溯
 * 与 60 秒未来偏移；测试可注入 now，生产时间语义不变。
 */
export const parsePubKeyProofMessage = (
  message: string,
  credential: PubKeyProofCredential,
  now: number = Date.now(),
): ParsedPubKeyProofMessage => {
  assertMessage(message);
  assertCredential(credential);

  const { uuid, timestamp, remainder } = parseLeadingProofFields(message, now);
  // 结构上至少要能容纳 username、credential id 与 public key 两处分隔。
  if (remainder.split(":").length < 3) fail("invalid-message");

  const suffix = `:${credential.id}:${credential.public_key}`;
  if (!remainder.endsWith(suffix)) fail("credential-mismatch");

  const username = remainder.slice(0, remainder.length - suffix.length);
  assertUsername(username);
  return { uuid, username, timestamp };
};

/**
 * 组成 `${uuidv7}:${credential.id}:${credential.public_key}`。
 * 不包含 username；不能通过空 username 与 legacy 格式互通。
 */
export const buildPubKeyCredentialProofMessage = (uuid: string, credential: PubKeyProofCredential): string => {
  parseUuidTimestamp(uuid);
  assertCredential(credential);

  const message = `${uuid}:${credential.id}:${credential.public_key}`;
  assertMessage(message);
  return message;
};

/**
 * 解析并校验 credential-only proof message。UUID 后的内容必须与传入 credential
 * 的 id 和 public key 完全一致，因此 legacy 的 username 段会被拒绝。
 */
export const parsePubKeyCredentialProofMessage = (
  message: string,
  credential: PubKeyProofCredential,
  now: number = Date.now(),
): ParsedPubKeyCredentialProofMessage => {
  assertMessage(message);
  assertCredential(credential);

  const { uuid, timestamp, remainder } = parseLeadingProofFields(message, now);
  if (remainder !== `${credential.id}:${credential.public_key}`) fail("credential-mismatch");
  return { uuid, timestamp };
};
