import * as openpgp from "openpgp";
import { beforeAll, describe, expect, it } from "vitest";
import { collectSuggestedUsernames } from "./keys";

let key: openpgp.Key;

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
