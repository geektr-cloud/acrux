export const PASSKEY_CHALLENGE_PREFIX = "pk1.";
export const PASSKEY_CHALLENGE_COOKIE = "__Host-acrux_passkey";
export const PASSKEY_CHALLENGE_MAX_AGE_SECONDS = 300;
export const PASSKEY_CHALLENGE_MAX_AGE_MS = PASSKEY_CHALLENGE_MAX_AGE_SECONDS * 1000;
const PASSKEY_CHALLENGE_CLOCK_SKEW_MS = 60_000;

export type PasskeyChallengeMode = "registration" | "authentication";

export interface PasskeyChallenge {
  mode: PasskeyChallengeMode;
  challenge: string;
  iat: number;
  rpID: string;
  origin: string;
  /** 注册挑战绑定发起时的 opaque session identity。 */
  identity?: string;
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

  const { mode, challenge, iat, rpID, origin, identity } = parsed;
  if (typeof mode !== "string" || mode !== expectedMode) return undefined;
  if (typeof challenge !== "string" || challenge.length === 0) return undefined;
  if (typeof iat !== "number" || !Number.isFinite(iat)) return undefined;
  if (typeof rpID !== "string" || rpID.length === 0) return undefined;
  if (typeof origin !== "string" || origin.length === 0) return undefined;
  if (identity !== undefined && typeof identity !== "string") return undefined;

  const age = now - iat;
  if (age > PASSKEY_CHALLENGE_MAX_AGE_MS || age < -PASSKEY_CHALLENGE_CLOCK_SKEW_MS) return undefined;

  return { mode, challenge, iat, rpID, origin, identity };
};
