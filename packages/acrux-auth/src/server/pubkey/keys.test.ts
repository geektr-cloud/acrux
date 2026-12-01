import * as openpgp from "openpgp";
import { beforeAll, describe, expect, it } from "vitest";
import { collectSuggestedUsernames, keyMatchesKeyId, normalizeFingerprint } from "./keys";

let key: openpgp.Key;
let v6Key: openpgp.Key;

beforeAll(async () => {
  const generated = await openpgp.generateKey({
    type: "curve25519",
    userIDs: [
      { name: "Worker E2E Test", email: "worker-e2e@example.com" },
      { name: "Secondary Person", email: "secondary@example.com" },
      // name 与第一个 UID 的 local-part 仅大小写不同，用于验证去重
      { name: "WORKER-E2E", email: "dupe@example.com" },
    ],
    format: "armored",
  });
  key = await openpgp.readKey({ armoredKey: generated.publicKey });

  const previousV6Keys = openpgp.config.v6Keys;
  openpgp.config.v6Keys = true;
  try {
    const generatedV6 = await openpgp.generateKey({
      type: "curve25519",
      userIDs: [{ name: "V6 Test", email: "v6@example.com" }],
      subkeys: [{ sign: true }],
      format: "armored",
    });
    v6Key = await openpgp.readKey({ armoredKey: generatedV6.publicKey });
  } finally {
    openpgp.config.v6Keys = previousV6Keys;
  }
});

describe("collectSuggestedUsernames", () => {
  it("puts each UID's email local-part before its display name and keeps UID order", () => {
    expect(collectSuggestedUsernames(key)).toEqual([
      "worker-e2e",
      "Worker E2E Test",
      "secondary",
      "Secondary Person",
      "dupe",
    ]);
  });

  it("appends source account fallbacks after all UID candidates", () => {
    expect(collectSuggestedUsernames(key, ["github-worker"])).toEqual([
      "worker-e2e",
      "Worker E2E Test",
      "secondary",
      "Secondary Person",
      "dupe",
      "github-worker",
    ]);
  });

  it("only suggests the matching UID's local-part and name when an email is given", () => {
    expect(collectSuggestedUsernames(key, [], { email: "Secondary@Example.com" })).toEqual([
      "secondary",
      "Secondary Person",
    ]);
  });
});

describe("keyMatchesKeyId", () => {
  it("matches v6 primary and subkey fingerprints exactly", () => {
    const fingerprints = [v6Key, ...v6Key.getSubkeys()].map((candidate) =>
      normalizeFingerprint(candidate.getFingerprint()),
    );

    expect(fingerprints).toHaveLength(2);
    for (const fingerprint of fingerprints) expect(keyMatchesKeyId(v6Key, fingerprint)).toBe(true);
  });

  it("matches the leading 16 hex long key ID of v6 primary and subkey fingerprints", () => {
    for (const candidate of [v6Key, ...v6Key.getSubkeys()]) {
      const fingerprint = normalizeFingerprint(candidate.getFingerprint());
      expect(fingerprint).toHaveLength(64);
      expect(keyMatchesKeyId(v6Key, fingerprint.slice(0, 16))).toBe(true);
      // 前 16 与后 16 必须不同，否则该向量无法区分 v6 与 v4 的取值方向。
      expect(fingerprint.slice(0, 16)).not.toBe(fingerprint.slice(-16));
    }
  });

  it("rejects the trailing 16 hex of a v6 fingerprint or an unrelated long key ID", () => {
    for (const candidate of [v6Key, ...v6Key.getSubkeys()]) {
      const fingerprint = normalizeFingerprint(candidate.getFingerprint());
      expect(keyMatchesKeyId(v6Key, fingerprint.slice(-16))).toBe(false);
    }
    expect(keyMatchesKeyId(v6Key, "0".repeat(16))).toBe(false);
  });

  it("keeps v4 long key IDs as the trailing 16 hex of the fingerprint", () => {
    const fingerprint = normalizeFingerprint(key.getFingerprint());

    expect(fingerprint).toHaveLength(40);
    expect(keyMatchesKeyId(key, fingerprint.slice(-16))).toBe(true);
    expect(keyMatchesKeyId(key, fingerprint.slice(0, 16))).toBe(false);
  });
});
