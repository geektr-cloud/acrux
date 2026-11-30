import { describe, expect, it } from "vitest";
import readme from "../../../packages/acrux-auth/README.md?raw";
import {
  PUBKEY_PROOF_MESSAGE_MAX_LENGTH,
  PUBKEY_PROOF_USERNAME_MAX_LENGTH,
} from "../../../packages/acrux-auth/src/pubkey-proof";

describe("@acrux/auth proof message README", () => {
  it("keeps documented message and username limits aligned with the shared contract", () => {
    expect(readme).toContain(`username 非空且 ≤ ${PUBKEY_PROOF_USERNAME_MAX_LENGTH} 字符`);
    expect(readme).toContain(`message ≤ ${PUBKEY_PROOF_MESSAGE_MAX_LENGTH} 字符`);
  });
});
