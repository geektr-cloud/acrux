export const PASSKEY_CHALLENGE_PREFIX = "pk1.";
export const PASSKEY_CHALLENGE_COOKIE = "__Host-acrux_passkey";
export const PASSKEY_CHALLENGE_MAX_AGE_SECONDS = 300;
export const PASSKEY_CHALLENGE_MAX_AGE_MS = PASSKEY_CHALLENGE_MAX_AGE_SECONDS * 1000;
const PASSKEY_CHALLENGE_CLOCK_SKEW_MS = 60_000;

/**
 * 匿名 attestation 注册挑战的固定用途身份。
 *
 * 匿名挑战同时带 `anonymous: true`，与 session 注册挑战互斥；
 * 即使应用写入了同名字符串的 session identity 也不能互换。
 */
export const PASSKEY_ANONYMOUS_REGISTRATION_IDENTITY = "!passkey-anonymous-attestation";

export type PasskeyChallengeMode = "registration" | "authentication";

export interface PasskeyChallenge {
  mode: PasskeyChallengeMode;
  challenge: string;
  iat: number;
  rpID: string;
  origin: string;
  /** 注册挑战绑定发起时的 opaque session identity；匿名注册是固定用途身份。 */
  identity?: string;
  /** 匿名 attestation 注册挑战；不允许携带 session identity。 */
  anonymous?: true;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

export const serializePasskeyChallenge = (challenge: PasskeyChallenge): string =>
  `${PASSKEY_CHALLENGE_PREFIX}${JSON.stringify(challenge)}`;

/**
 * 解析并校验服务端签名 cookie 中的挑战。用途前缀、mode 与有效期都在这里收口。
 */
export const parsePasskeyChallenge = (
  raw: string | false | undefined,
  expectedMode: PasskeyChallengeMode,
  now: number = Date.now(),
): PasskeyChallenge | undefined => {
  if (typeof raw !== "string" || !raw.startsWith(PASSKEY_CHALLENGE_PREFIX)) return undefined;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(PASSKEY_CHALLENGE_PREFIX.length));
  } catch {
    return undefined;
  }
  if (!isRecord(parsed)) return undefined;

  const { mode, challenge, iat, rpID, origin, identity, anonymous } = parsed;
  if (typeof mode !== "string" || mode !== expectedMode) return undefined;
  if (typeof challenge !== "string" || challenge.length === 0) return undefined;
  if (typeof iat !== "number" || !Number.isFinite(iat)) return undefined;
  if (typeof rpID !== "string" || rpID.length === 0) return undefined;
  if (typeof origin !== "string" || origin.length === 0) return undefined;
  if (identity !== undefined && typeof identity !== "string") return undefined;
  if (anonymous !== undefined && anonymous !== true) return undefined;
  // 匿名注册必须是固定用途身份且只出现在 registration 挑战里。
  if (anonymous === true) {
    if (mode !== "registration") return undefined;
    if (identity !== PASSKEY_ANONYMOUS_REGISTRATION_IDENTITY) return undefined;
  }

  const age = now - iat;
  if (age > PASSKEY_CHALLENGE_MAX_AGE_MS || age < -PASSKEY_CHALLENGE_CLOCK_SKEW_MS) return undefined;

  return { mode, challenge, iat, rpID, origin, identity, ...(anonymous === true ? { anonymous: true as const } : {}) };
};
