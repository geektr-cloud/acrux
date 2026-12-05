import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PUBKEY_PROOF_MESSAGE_MAX_LENGTH, PUBKEY_PROOF_USERNAME_MAX_LENGTH } from "./pubkey-proof";

describe("@geektr.cloud/acrux-auth proof message README", () => {
  it("keeps documented message and username limits aligned with the shared contract", () => {
    const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

    expect(readme).toContain(`username 非空且 ≤ ${PUBKEY_PROOF_USERNAME_MAX_LENGTH} 字符`);
    expect(readme).toContain(`message ≤ ${PUBKEY_PROOF_MESSAGE_MAX_LENGTH} 字符`);
  });
});
