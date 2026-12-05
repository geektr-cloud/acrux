import type { ResolvedPubKey } from "@geektr.cloud/acrux-auth";

/**
 * PubKeyClient 展示用固定 mock。
 *
 * DEMO ONLY：fingerprint、armor 与消息都不是真实 OpenPGP 数据，不能被任何
 * resolver / 验签逻辑接受；仅供 /ui 的组件演示与整页示例使用。
 */
export const PUBKEY_CLIENT_DEMO_LABEL = "DEMO ONLY";

export const PUBKEY_CLIENT_DEMO_NOTICE =
  "演示数据：fingerprint、armored key 与消息均为固定 mock，不是真实 OpenPGP 公钥，也不会请求 resolver 或注册接口。";

export const PUBKEY_CLIENT_DEMO_MESSAGE = [
  "acrux PubKeyClient 演示消息",
  "这段文本只用于生成示例签名命令，不会被提交或验签。",
].join("\n");

const DEMO_ARMORED_KEY = `-----BEGIN PGP PUBLIC KEY BLOCK-----
Comment: ${PUBKEY_CLIENT_DEMO_LABEL} - not a real OpenPGP public key

RE1PIERFTU8gT05MWQ==
-----END PGP PUBLIC KEY BLOCK-----`;

export const PUBKEY_CLIENT_DEMO_KEYS: ResolvedPubKey[] = [
  {
    fingerprint: "D3ADB33FD3ADB33FD3ADB33FD3ADB33FD3ADB33F",
    armoredKey: DEMO_ARMORED_KEY,
    suggested_usernames: ["demo-user", "demo@example.com"],
  },
  {
    fingerprint: "0DE0DE0D0DE0DE0D0DE0DE0D0DE0DE0D0DE0DE0D",
    armoredKey: DEMO_ARMORED_KEY.replace("not a real", "still not a real"),
    suggested_usernames: ["demo-secondary"],
  },
];

export const PUBKEY_CLIENT_DEMO_SUBMIT_MESSAGE = "演示提交已接收（未调用验签接口）";
