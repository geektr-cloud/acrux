import * as openpgp from "openpgp";
import { describe, expect, it } from "vitest";
import {
  EXPIRED_SIGNATURE,
  EXPIRED_SIGNATURE_FINGERPRINT,
  EXPIRED_SIGNATURE_KEY,
  EXPIRED_SIGNATURE_MESSAGE,
  GPG_FINGERPRINT,
  GPG_KEY,
  GPG_MESSAGE,
  GPG_SIGNATURE,
  MESSAGE,
  alice,
  bob,
  expiredKey,
  revokedKey,
  revokedSubkey,
  signDetached,
} from "./fixtures";
import { resolvePubKey } from "./resolve";
import { verifyDetachedSignature } from "./verify";

const twoKeys = async () => {
  const [aliceKey, bobKey] = await Promise.all([alice(), bob()]);
  const [aliceResolved, bobResolved] = await Promise.all([
    resolvePubKey(aliceKey.publicKey),
    resolvePubKey(bobKey.publicKey),
  ]);
  return { aliceKey, bobKey, aliceResolved, bobResolved };
};

const combineSignatures = async (...armoredSignatures: string[]): Promise<string> => {
  const chunks: Uint8Array[] = [];
  for (const armored of armoredSignatures) {
    const parsed = await openpgp.readSignature({ armoredSignature: armored });
    const written = parsed.write();
    if (!(written instanceof Uint8Array)) throw new Error("fixture: expected non-stream signature");
    chunks.push(written);
  }

  const bytes = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.byteLength, 0));
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return openpgp.armor(openpgp.enums.armor.signature, bytes);
};

const signWith = async (
  privateKeys: openpgp.PrivateKey[],
  message: string,
  options: { text?: boolean; date?: Date } = {},
): Promise<string> => {
  if (options.text) {
    return openpgp.sign({
      message: await openpgp.createMessage({ text: message }),
      signingKeys: privateKeys,
      detached: true,
      format: "armored",
      ...(options.date ? { date: options.date } : {}),
    });
  }
  return openpgp.sign({
    message: await openpgp.createMessage({ binary: new TextEncoder().encode(message) }),
    signingKeys: privateKeys,
    detached: true,
    format: "armored",
    ...(options.date ? { date: options.date } : {}),
  });
};

describe("verifyDetachedSignature", () => {
  it("verifies a gpg-style binary detached signature made by a signing subkey", async () => {
    const { aliceKey, aliceResolved } = await twoKeys();
    const signature = await signDetached(aliceKey, MESSAGE);

    const issuer = await openpgp.readSignature({ armoredSignature: signature });
    expect(issuer.getSigningKeyIDs()[0]?.toHex()).not.toBe(aliceKey.keyId);

    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message: MESSAGE,
        signature,
      }),
    ).resolves.toBe(true);
  });

  it("allows signatures up to the 60s skew window and rejects further-future ones", async () => {
    const { aliceKey, aliceResolved } = await twoKeys();
    const now = Date.now();

    const nearFuture = await signWith([aliceKey.privateKey], MESSAGE, { date: new Date(now + 30_000) });
    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message: MESSAGE,
        signature: nearFuture,
      }),
    ).resolves.toBe(true);

    const farFuture = await signWith([aliceKey.privateKey], MESSAGE, { date: new Date(now + 90_000) });
    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message: MESSAGE,
        signature: farFuture,
      }),
    ).resolves.toBe(false);
  });

  it("ignores other-key failures in a multi-signature armor", async () => {
    const { aliceKey, bobKey, aliceResolved } = await twoKeys();
    const signature = await signWith([aliceKey.privateKey, bobKey.privateKey], MESSAGE);

    const parsed = await openpgp.readSignature({ armoredSignature: signature });
    expect(parsed.packets).toHaveLength(2);

    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message: MESSAGE,
        signature,
      }),
    ).resolves.toBe(true);
  });

  it("rejects text-mode detached signatures", async () => {
    const { aliceKey, bobKey, aliceResolved } = await twoKeys();

    const textSignature = await signWith([aliceKey.privateKey], MESSAGE, { text: true });
    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message: MESSAGE,
        signature: textSignature,
      }),
    ).resolves.toBe(false);

    const textMultiSignature = await signWith([aliceKey.privateKey, bobKey.privateKey], MESSAGE, { text: true });
    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message: MESSAGE,
        signature: textMultiSignature,
      }),
    ).resolves.toBe(false);
  });

  it("ignores another key's text signature when the selected key has a binary signature", async () => {
    const { aliceKey, bobKey, aliceResolved } = await twoKeys();
    const binarySignature = await signWith([aliceKey.privateKey], MESSAGE);
    const otherTextSignature = await signWith([bobKey.privateKey], MESSAGE, { text: true });
    const combined = await combineSignatures(binarySignature, otherTextSignature);

    const parsed = await openpgp.readSignature({ armoredSignature: combined });
    expect(parsed.packets.map((packet) => packet.signatureType)).toEqual([
      openpgp.enums.signature.binary,
      openpgp.enums.signature.text,
    ]);

    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message: MESSAGE,
        signature: combined,
      }),
    ).resolves.toBe(true);
  });

  it("verifies a real GnuPG signature over exact bytes, including CRLF", async () => {
    const keys = await resolvePubKey(GPG_KEY);
    const options = {
      keys,
      fingerprint: GPG_FINGERPRINT,
      message: GPG_MESSAGE,
      signature: GPG_SIGNATURE,
    };

    await expect(verifyDetachedSignature(options)).resolves.toBe(true);
    await expect(verifyDetachedSignature({ ...options, message: GPG_MESSAGE.replaceAll("\r\n", "\n") })).resolves.toBe(
      false,
    );
  });

  it("selects only the primary fingerprint match from a larger key list", async () => {
    const { aliceKey, aliceResolved, bobResolved } = await twoKeys();
    const signature = await signDetached(aliceKey, MESSAGE);

    await expect(
      verifyDetachedSignature({
        keys: [...bobResolved, ...aliceResolved],
        fingerprint: aliceKey.fingerprint,
        message: MESSAGE,
        signature,
      }),
    ).resolves.toBe(true);
  });

  it("finds the fingerprint match inside a multi-key armored entry", async () => {
    const { aliceKey, bobKey, aliceResolved } = await twoKeys();
    const signature = await signDetached(aliceKey, MESSAGE);
    const aliceEntry = aliceResolved[0];
    if (!aliceEntry) throw new Error("expected resolved Alice key");

    await expect(
      verifyDetachedSignature({
        keys: [{ ...aliceEntry, armoredKey: `${bobKey.publicKey}\n${aliceKey.publicKey}` }],
        fingerprint: aliceKey.fingerprint,
        message: MESSAGE,
        signature,
      }),
    ).resolves.toBe(true);
  });

  it("rejects a signature from another key, even if that key is provided", async () => {
    const { bobKey, aliceResolved, bobResolved } = await twoKeys();
    const signature = await signDetached(bobKey, MESSAGE);

    await expect(
      verifyDetachedSignature({
        keys: [...aliceResolved, ...bobResolved],
        fingerprint: aliceResolved[0]?.fingerprint ?? "",
        message: MESSAGE,
        signature,
      }),
    ).resolves.toBe(false);
  });

  it("rejects a tampered message", async () => {
    const { aliceKey, aliceResolved } = await twoKeys();
    const signature = await signDetached(aliceKey, MESSAGE);

    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message: `${MESSAGE}tampered`,
        signature,
      }),
    ).resolves.toBe(false);
  });

  it("signs exact binary UTF-8 bytes without newline normalization", async () => {
    const { aliceKey, aliceResolved } = await twoKeys();
    const message = "line one\nline two\n";
    const signature = await signDetached(aliceKey, message);

    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message,
        signature,
      }),
    ).resolves.toBe(true);

    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message: message.replaceAll("\n", "\r\n"),
        signature,
      }),
    ).resolves.toBe(false);

    const bytesSignature = await signDetached(aliceKey, "binary\u0000payload");
    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message: new TextEncoder().encode("binary\u0000payload"),
        signature: bytesSignature,
      }),
    ).resolves.toBe(true);
  });

  it("accepts a Windows PowerShell signature over BOM plus message plus CRLF for string messages", async () => {
    const { aliceKey, aliceResolved } = await twoKeys();
    const signature = await signWith([aliceKey.privateKey], `\uFEFF${MESSAGE}\r\n`);
    const options = {
      keys: aliceResolved,
      fingerprint: aliceKey.fingerprint,
      message: MESSAGE,
      signature,
    };

    await expect(verifyDetachedSignature(options)).resolves.toBe(true);
    await expect(verifyDetachedSignature({ ...options, message: new TextEncoder().encode(MESSAGE) })).resolves.toBe(
      false,
    );
  });

  it("does not extend Windows PowerShell compatibility to other byte variants", async () => {
    const { aliceKey, aliceResolved } = await twoKeys();

    for (const signedMessage of [`${MESSAGE}\n`, `${MESSAGE}\r\n`, `\uFEFF${MESSAGE}`]) {
      const signature = await signWith([aliceKey.privateKey], signedMessage);
      await expect(
        verifyDetachedSignature({
          keys: aliceResolved,
          fingerprint: aliceKey.fingerprint,
          message: MESSAGE,
          signature,
        }),
      ).resolves.toBe(false);
    }
  });

  it("returns false for a revoked primary key", async () => {
    const fixture = await revokedKey();
    const keys = await resolvePubKey(fixture.keys.publicKey);

    await expect(
      verifyDetachedSignature({
        keys,
        fingerprint: fixture.keys.fingerprint,
        message: fixture.message,
        signature: fixture.signature,
      }),
    ).resolves.toBe(false);
  });

  it("returns false for a revoked signing subkey", async () => {
    const fixture = await revokedSubkey();
    const keys = await resolvePubKey(fixture.keys.publicKey);

    await expect(
      verifyDetachedSignature({
        keys,
        fingerprint: fixture.keys.fingerprint,
        message: fixture.message,
        signature: fixture.signature,
      }),
    ).resolves.toBe(false);
  });

  it("returns false for an expired primary key", async () => {
    const fixture = await expiredKey();
    const keys = await resolvePubKey(fixture.keys.publicKey);

    await expect(
      verifyDetachedSignature({
        keys,
        fingerprint: fixture.keys.fingerprint,
        message: fixture.message,
        signature: fixture.signature,
      }),
    ).resolves.toBe(false);
  });

  it("returns false for an expired detached signature", async () => {
    const keys = await resolvePubKey(EXPIRED_SIGNATURE_KEY);

    await expect(
      verifyDetachedSignature({
        keys,
        fingerprint: EXPIRED_SIGNATURE_FINGERPRINT,
        message: EXPIRED_SIGNATURE_MESSAGE,
        signature: EXPIRED_SIGNATURE,
      }),
    ).resolves.toBe(false);
  });

  it("returns false when no fingerprint matches", async () => {
    const { aliceKey, bobResolved } = await twoKeys();
    const signature = await signDetached(aliceKey, MESSAGE);

    await expect(
      verifyDetachedSignature({
        keys: bobResolved,
        fingerprint: aliceKey.fingerprint,
        message: MESSAGE,
        signature,
      }),
    ).resolves.toBe(false);
  });

  it("accepts a lowercase fingerprint with spaces", async () => {
    const { aliceKey, aliceResolved } = await twoKeys();
    const signature = await signDetached(aliceKey, MESSAGE);
    const spaced = aliceKey.fingerprint
      .toLowerCase()
      .replace(/(.{8})/g, "$1 ")
      .trim();

    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: spaced,
        message: MESSAGE,
        signature,
      }),
    ).resolves.toBe(true);
  });

  it("throws clear errors for malformed fingerprints and signatures", async () => {
    const { aliceKey, aliceResolved } = await twoKeys();
    const signature = await signDetached(aliceKey, MESSAGE);

    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: "not-a-fingerprint",
        message: MESSAGE,
        signature,
      }),
    ).rejects.toMatchObject({ code: "invalid-input" });

    await expect(
      verifyDetachedSignature({
        keys: aliceResolved,
        fingerprint: aliceKey.fingerprint,
        message: MESSAGE,
        signature: "not-a-signature",
      }),
    ).rejects.toMatchObject({ code: "invalid-input" });
  });
});
