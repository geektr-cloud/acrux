import { describe, expect, it } from "vitest";
import {
  buildPubKeyProofMessage,
  parsePubKeyProofMessage,
  PUBKEY_PROOF_CREDENTIAL_ID_MAX_LENGTH,
  PUBKEY_PROOF_CREDENTIAL_PUBLIC_KEY_MAX_LENGTH,
  PUBKEY_PROOF_MAX_AGE_MS,
  PUBKEY_PROOF_MAX_FUTURE_MS,
  PUBKEY_PROOF_MESSAGE_MAX_LENGTH,
  PUBKEY_PROOF_USERNAME_MAX_LENGTH,
  PubKeyProofError,
  type PubKeyProofCredential,
  type PubKeyProofErrorCode,
} from "./pubkey-proof";

const NOW = 1_800_000_000_000;
const UUID = uuidAt(NOW);
const CREDENTIAL = { id: "credential-id", public_key: "cHVibGljLWtleQ" };

function uuidAt(timestamp: number): string {
  const hex = timestamp.toString(16).padStart(12, "0");
  return `${hex.slice(0, 8)}-${hex.slice(8)}-7000-8000-000000000000`;
}

const expectProofError = (operation: () => unknown, code: PubKeyProofErrorCode): void => {
  let caught: unknown;
  try {
    operation();
  } catch (error) {
    caught = error;
  }
  if (!(caught instanceof PubKeyProofError)) expect.fail(`Expected PubKeyProofError(${code})`);
  expect(caught.code).toBe(code);
};

describe("pubkey proof message", () => {
  it("round-trips a colon-containing username and the UUIDv7 timestamp", () => {
    const message = buildPubKeyProofMessage(UUID, "alice:work:admin", CREDENTIAL);

    expect(message).toBe(`${UUID}:alice:work:admin:${CREDENTIAL.id}:${CREDENTIAL.public_key}`);
    expect(parsePubKeyProofMessage(message, CREDENTIAL, NOW)).toEqual({
      uuid: UUID,
      username: "alice:work:admin",
      timestamp: NOW,
    });
  });

  it("accepts uppercase canonical UUIDv7 and rejects malformed UUIDs in both directions", () => {
    const uppercase = UUID.toUpperCase();
    const message = buildPubKeyProofMessage(uppercase, "alice", CREDENTIAL);
    expect(parsePubKeyProofMessage(message, CREDENTIAL, NOW).uuid).toBe(uppercase);

    const versionFour = `${UUID.slice(0, 14)}4${UUID.slice(15)}`;
    const invalidVariant = `${UUID.slice(0, 19)}c${UUID.slice(20)}`;
    for (const uuid of [UUID.replaceAll("-", ""), versionFour, invalidVariant, "not-a-uuid"]) {
      expectProofError(() => buildPubKeyProofMessage(uuid, "alice", CREDENTIAL), "invalid-message");
      expectProofError(
        () => parsePubKeyProofMessage(message.replace(uppercase, uuid), CREDENTIAL, NOW),
        "invalid-message",
      );
    }
  });

  it("rejects blank, newline-containing and oversized usernames in both directions", () => {
    const message = buildPubKeyProofMessage(UUID, "alice", CREDENTIAL);
    const invalidUsernames = [
      "",
      "   ",
      "alice\nwork",
      "alice\rwork",
      "a".repeat(PUBKEY_PROOF_USERNAME_MAX_LENGTH + 1),
    ];

    for (const username of invalidUsernames) {
      expectProofError(() => buildPubKeyProofMessage(UUID, username, CREDENTIAL), "invalid-message");
      expectProofError(
        () => parsePubKeyProofMessage(message.replace("alice", username), CREDENTIAL, NOW),
        "invalid-message",
      );
    }
  });

  it("accepts username and credential fields at their exact length limits", () => {
    const username = "u".repeat(PUBKEY_PROOF_USERNAME_MAX_LENGTH);
    const credential = {
      id: "i".repeat(PUBKEY_PROOF_CREDENTIAL_ID_MAX_LENGTH),
      public_key: "k".repeat(PUBKEY_PROOF_CREDENTIAL_PUBLIC_KEY_MAX_LENGTH),
    };
    const message = buildPubKeyProofMessage(UUID, username, credential);

    expect(message.length).toBeLessThanOrEqual(PUBKEY_PROOF_MESSAGE_MAX_LENGTH);
    expect(parsePubKeyProofMessage(message, credential, NOW)).toEqual({ uuid: UUID, username, timestamp: NOW });
  });

  it("rejects empty, oversized and newline-containing credential fields", () => {
    const message = buildPubKeyProofMessage(UUID, "alice", CREDENTIAL);
    const invalidCredentials: PubKeyProofCredential[] = [
      { id: "", public_key: CREDENTIAL.public_key },
      { id: CREDENTIAL.id, public_key: "" },
      { id: "i".repeat(PUBKEY_PROOF_CREDENTIAL_ID_MAX_LENGTH + 1), public_key: CREDENTIAL.public_key },
      { id: CREDENTIAL.id, public_key: "k".repeat(PUBKEY_PROOF_CREDENTIAL_PUBLIC_KEY_MAX_LENGTH + 1) },
    ];

    for (const credential of invalidCredentials) {
      expectProofError(() => buildPubKeyProofMessage(UUID, "alice", credential), "invalid-message");
      expectProofError(() => parsePubKeyProofMessage(message, credential, NOW), "invalid-message");
    }
    expectProofError(
      () => buildPubKeyProofMessage(UUID, "alice", { ...CREDENTIAL, public_key: `${CREDENTIAL.public_key}\n` }),
      "invalid-message",
    );
  });

  it("distinguishes credential suffix mismatches from malformed messages", () => {
    const message = buildPubKeyProofMessage(UUID, "alice", CREDENTIAL);

    expectProofError(
      () => parsePubKeyProofMessage(message, { ...CREDENTIAL, id: "another-id" }, NOW),
      "credential-mismatch",
    );
    expectProofError(
      () => parsePubKeyProofMessage(message, { ...CREDENTIAL, public_key: "another-key" }, NOW),
      "credential-mismatch",
    );
    expectProofError(() => parsePubKeyProofMessage(`${UUID}:alice`, CREDENTIAL, NOW), "invalid-message");
  });

  it("accepts exact time-window boundaries and rejects one millisecond beyond them", () => {
    const oldest = buildPubKeyProofMessage(uuidAt(NOW - PUBKEY_PROOF_MAX_AGE_MS), "alice", CREDENTIAL);
    const newest = buildPubKeyProofMessage(uuidAt(NOW + PUBKEY_PROOF_MAX_FUTURE_MS), "alice", CREDENTIAL);
    expect(parsePubKeyProofMessage(oldest, CREDENTIAL, NOW).timestamp).toBe(NOW - PUBKEY_PROOF_MAX_AGE_MS);
    expect(parsePubKeyProofMessage(newest, CREDENTIAL, NOW).timestamp).toBe(NOW + PUBKEY_PROOF_MAX_FUTURE_MS);

    const stale = buildPubKeyProofMessage(uuidAt(NOW - PUBKEY_PROOF_MAX_AGE_MS - 1), "alice", CREDENTIAL);
    const future = buildPubKeyProofMessage(uuidAt(NOW + PUBKEY_PROOF_MAX_FUTURE_MS + 1), "alice", CREDENTIAL);
    expectProofError(() => parsePubKeyProofMessage(stale, CREDENTIAL, NOW), "outside-time-window");
    expectProofError(() => parsePubKeyProofMessage(future, CREDENTIAL, NOW), "outside-time-window");
  });

  it("applies the message limit before suffix matching", () => {
    const message = buildPubKeyProofMessage(UUID, "alice", CREDENTIAL);
    const atLimit = message.padEnd(PUBKEY_PROOF_MESSAGE_MAX_LENGTH, "x");
    const aboveLimit = message.padEnd(PUBKEY_PROOF_MESSAGE_MAX_LENGTH + 1, "x");

    expectProofError(() => parsePubKeyProofMessage(atLimit, CREDENTIAL, NOW), "credential-mismatch");
    expectProofError(() => parsePubKeyProofMessage(aboveLimit, CREDENTIAL, NOW), "invalid-message");
  });
});
