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
