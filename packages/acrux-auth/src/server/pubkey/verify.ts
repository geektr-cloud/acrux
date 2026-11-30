import * as openpgp from "openpgp";
import type { ResolvedPubKey } from "../../pubkey-types";
import { PubKeyError } from "./errors";
import { normalizeFingerprint, normalizeFullFingerprint, parsePublicKeyInput } from "./keys";

export interface VerifyDetachedSignatureOptions {
  /** 候选公钥集合；只会使用 primary fingerprint 完全匹配的那一把。 */
  keys: readonly ResolvedPubKey[];
  /** 期望的 primary key fingerprint；大小写与空格会被规范化。 */
  fingerprint: string;
  /** 被签名的原始消息。string 另有 Windows PowerShell 兼容候选；Uint8Array 严格按原字节。 */
  message: string | Uint8Array;
  /** armored detached signature。 */
  signature: string;
}

/** 允许消息层 UUID 的 +60s 未来时间窗，但 key/subkey 当前有效性仍按真实 now 判断。 */
const VERIFY_CLOCK_SKEW_MS = 60_000;

const readCandidateKeys = async (armoredKey: string): Promise<openpgp.Key[]> => {
  try {
    return await parsePublicKeyInput(armoredKey);
  } catch {
    return [];
  }
};

/**
 * 验证 armored detached signature。只使用 fingerprint 指向的 primary key，
 * 并只接受它自己的合法 signing subkey。签名不匹配、key/subkey 过期或撤销、
 * 签名过期等情况返回 false；fingerprint 或 signature 本身格式非法则抛
 * `PubKeyError("invalid-input")`。哈希算法与最小 key 强度沿用 openpgp 默认。
 * string message 先尝试原始 UTF-8 bytes，失败后仅额外尝试 Windows PowerShell
 * 管道产生的 EF BB BF + 原始 bytes + 0D 0A；Uint8Array 不增加候选。
 */
export const verifyDetachedSignature = async ({
  keys,
  fingerprint,
  message,
  signature,
}: VerifyDetachedSignatureOptions): Promise<boolean> => {
  const expectedFingerprint = normalizeFullFingerprint(fingerprint);

  if (typeof message !== "string" && !(message instanceof Uint8Array)) {
    throw new PubKeyError("invalid-input", "message must be a string or Uint8Array");
  }
  if (typeof signature !== "string" || signature.trim() === "") {
    throw new PubKeyError("invalid-input", "signature must be a non-empty armored string");
  }

  let signingKey: openpgp.Key | undefined;
  for (const candidate of keys) {
    const key = (await readCandidateKeys(candidate.armoredKey)).find(
      (item) => normalizeFingerprint(item.getFingerprint()) === expectedFingerprint,
    );
    if (!key) continue;
    signingKey = key;
    break;
  }
  if (!signingKey) return false;

  let detachedSignature: openpgp.Signature;
  try {
    detachedSignature = await openpgp.readSignature({ armoredSignature: signature });
  } catch (cause) {
    throw new PubKeyError("invalid-input", "Invalid armored detached signature", { cause });
  }

  const now = new Date();
  const verifyDate = new Date(now.getTime() + VERIFY_CLOCK_SKEW_MS);
  const binary = typeof message === "string" ? new TextEncoder().encode(message) : message;
  const binaryCandidates = [binary];
  if (typeof message === "string") {
    // Windows PowerShell 管道可能给原始 UTF-8 bytes 加 BOM，并在末尾追加 CRLF。
    // 只兼容这一种完整 byte sequence，不做 trim、换行归一化或独立 BOM 去除。
    const powershellBinary = new Uint8Array(binary.byteLength + 5);
    powershellBinary.set([0xef, 0xbb, 0xbf]);
    powershellBinary.set(binary, 3);
    powershellBinary.set([0x0d, 0x0a], binary.byteLength + 3);
    binaryCandidates.push(powershellBinary);
  }

  try {
    // 当前状态必须有效：OpenPGP.js 的验签主要检查签名时刻的 key 有效性，
    // 这里额外拒绝“签名之后才过期/撤销”的 key。
    await signingKey.verifyPrimaryKey(now);

    for (const candidateBinary of binaryCandidates) {
      const result = await openpgp.verify({
        message: await openpgp.createMessage({ binary: candidateBinary }),
        signature: detachedSignature,
        verificationKeys: signingKey,
        date: verifyDate,
      });

      let verified = false;
      for (const candidate of result.signatures) {
        try {
          await candidate.verified;

          // gpg --detach-sign 非 textmode 才是 binary；text 签名会引入换行归一化，
          // 不作为有效候选。
          const signaturePacket = (await candidate.signature).packets[0];
          if (signaturePacket?.signatureType !== openpgp.enums.signature.binary) continue;

          // 实际使用的 primary key 或 signing subkey 也必须当前有效。
          await signingKey.getSigningKey(candidate.keyID, now);
          verified = true;
        } catch {
          // 多签名 armor 中其它 key 的失败 packet 不影响合法候选。
        }
      }
      if (verified) return true;
    }
    return false;
  } catch {
    return false;
  }
};
