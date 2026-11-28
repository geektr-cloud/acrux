import { cose, decodeCredentialPublicKey, isoBase64URL } from "@simplewebauthn/server/helpers";

/** 单凭据配置：`id` 是凭据 ID，`publicKey` 是未填充 base64url 的 COSE 公钥。 */
export interface PasskeyCredentialConfig {
  id: string;
  publicKey: string;
}

export interface ResolvedPasskeyCredential {
  id: string;
  publicKey: ReturnType<typeof isoBase64URL.toBuffer>;
}

export interface PasskeyRelyingParty {
  /** 完整 origin（含端口），作为 `expectedOrigin`。 */
  origin: string;
  /** RP ID 必须是 origin 的 hostname，不含端口。 */
  rpID: string;
}

export const resolvePasskeyRelyingParty = (
  publicOrigin: string | undefined,
  requestUrl: string,
): PasskeyRelyingParty => {
  const origin = publicOrigin ?? new URL(requestUrl).origin;
  return { origin, rpID: new URL(origin).hostname };
};

/**
 * 非空、未填充、可逆的 canonical base64url；长度模 4 余 1 不可能解码。
 */
const isCanonicalBase64Url = (value: string): boolean => {
  if (!value || value.length % 4 === 1) return false;
  if (!isoBase64URL.isBase64URL(value) || value !== isoBase64URL.trimPadding(value)) return false;
  return isoBase64URL.fromBuffer(isoBase64URL.toBuffer(value)) === value;
};

/** 用库的 COSE key 类型守卫确认 kty / alg / 必需字段，避免接受不完整配置。 */
const isUsableCosePublicKey = (coseKey: ReturnType<typeof decodeCredentialPublicKey>): boolean => {
  if (!cose.isCOSEKty(coseKey.get(cose.COSEKEYS.kty)) || !cose.isCOSEAlg(coseKey.get(cose.COSEKEYS.alg))) {
    return false;
  }

  if (cose.isCOSEPublicKeyEC2(coseKey)) {
    return (
      cose.isCOSECrv(coseKey.get(cose.COSEKEYS.crv)) &&
      Boolean(coseKey.get(cose.COSEKEYS.x)) &&
      Boolean(coseKey.get(cose.COSEKEYS.y))
    );
  }
  if (cose.isCOSEPublicKeyOKP(coseKey)) {
    return cose.isCOSECrv(coseKey.get(cose.COSEKEYS.crv)) && Boolean(coseKey.get(cose.COSEKEYS.x));
  }
  if (cose.isCOSEPublicKeyRSA(coseKey)) {
    return Boolean(coseKey.get(cose.COSEKEYS.n)) && Boolean(coseKey.get(cose.COSEKEYS.e));
  }
  if (cose.isCOSEPublicKeyAKP(coseKey)) {
    return Boolean(coseKey.get(cose.COSEKEYS.pub));
  }
  return false;
};

const assertCosePublicKey = (publicKey: ReturnType<typeof isoBase64URL.toBuffer>): void => {
  let decoded: unknown;
  try {
    decoded = decodeCredentialPublicKey(publicKey);
  } catch {
    throw new Error("createPasskeyRoutes: credential.publicKey must be a valid COSE public key");
  }

  if (!(decoded instanceof Map) || !isUsableCosePublicKey(decoded as ReturnType<typeof decodeCredentialPublicKey>)) {
    throw new Error("createPasskeyRoutes: credential.publicKey must be a valid COSE public key");
  }
};

/**
 * 启动时校验并解码凭据。要求 canonical 未填充 base64url，publicKey 还要能解码为 COSE。
 */
export const parsePasskeyCredential = (credential?: PasskeyCredentialConfig): ResolvedPasskeyCredential | undefined => {
  if (!credential) return undefined;

  const { id, publicKey } = credential;
  if (!isCanonicalBase64Url(id)) {
    throw new Error("createPasskeyRoutes: credential.id must be a canonical unpadded base64url string");
  }
  if (!isCanonicalBase64Url(publicKey)) {
    throw new Error("createPasskeyRoutes: credential.publicKey must be a canonical unpadded base64url string");
  }

  const decoded = isoBase64URL.toBuffer(publicKey);
  assertCosePublicKey(decoded);

  return { id, publicKey: decoded };
};

export const encodeCredentialPublicKey = (publicKey: ReturnType<typeof isoBase64URL.toBuffer>): string =>
  isoBase64URL.fromBuffer(publicKey);
