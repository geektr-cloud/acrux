import type { PasskeyRegistrationMetadata } from "./passkey-metadata";
import type { PubKeyProofCredential } from "./pubkey-proof";

/**
 * 已解析的 OpenPGP 公钥。此文件必须保持 client-safe：只含纯类型，不导入
 * openpgp、Node 内置模块或任何服务端代码。
 */
export interface ResolvedPubKey {
  /** primary key fingerprint，无空格大写 hex（v4 为 40 位，v6 为 64 位）。 */
  fingerprint: string;
  /** 单把公钥的 ASCII armor，可直接交给 openpgp.readKey。 */
  armoredKey: string;
  /** 由所有 UID 的 name / email local-part 及来源账号汇总的去重候选用户名。 */
  suggested_usernames: string[];
}

export type PubKeyResolverStatus = "loading" | "ready" | "error";

export type PubKeyPasskeyCredential = PubKeyProofCredential;

/** `POST /register` 请求体；字段名与浏览器端 PGP proof 一致。 */
export interface PubKeyPasskeyRegisterRequest {
  fingerprint: string;
  message: string;
  signature: string;
  credential: PubKeyPasskeyCredential;
  /** 可选注册元数据；不进入 proof message，也不参与验签或凭据存储。 */
  metadata?: PasskeyRegistrationMetadata;
}

export interface PubKeyPasskeyKeysResponse {
  status: PubKeyResolverStatus;
  keys: ResolvedPubKey[];
}

export type PubKeyPasskeyRefreshResponse = PubKeyPasskeyKeysResponse;

export interface PubKeyPasskeyRegisterResponse {
  registered: true;
  id: string;
}
