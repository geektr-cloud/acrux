import * as openpgp from "openpgp";

export const MESSAGE = "hello acrux\nsecond line\n";

export interface KeyFixture {
  publicKey: string;
  privateKey: openpgp.PrivateKey;
  publicKeyObject: openpgp.Key;
  fingerprint: string;
  keyId: string;
}

export interface SignedFixture {
  keys: KeyFixture;
  signature: string;
  message: string;
}

const encoder = new TextEncoder();

const createKey = async (options: openpgp.KeyOptions): Promise<KeyFixture> => {
  const generated = await openpgp.generateKey({ type: "curve25519", ...options, format: "armored" });
  const privateKey = await openpgp.readPrivateKey({ armoredKey: generated.privateKey });
  const publicKeyObject = await openpgp.readKey({ armoredKey: generated.publicKey });
  return {
    publicKey: generated.publicKey,
    privateKey,
    publicKeyObject,
    fingerprint: publicKeyObject.getFingerprint().toUpperCase(),
    keyId: publicKeyObject.getKeyID().toHex().toUpperCase(),
  };
};

export const signDetached = async (fixture: KeyFixture, message: string, date?: Date): Promise<string> =>
  openpgp.sign({
    message: await openpgp.createMessage({ binary: encoder.encode(message) }),
    signingKeys: fixture.privateKey,
    detached: true,
    format: "armored",
    ...(date ? { date } : {}),
  });

let alicePromise: Promise<KeyFixture> | undefined;
export const alice = (): Promise<KeyFixture> =>
  (alicePromise ??= createKey({
    userIDs: [
      { name: "Alice Example", email: "alice@example.com" },
      { name: "Alice Work", email: "alice@corp.example" },
    ],
    subkeys: [{ sign: true }, { sign: false }],
  }));

let bobPromise: Promise<KeyFixture> | undefined;
export const bob = (): Promise<KeyFixture> =>
  (bobPromise ??= createKey({
    userIDs: [{ name: "Bob Builder", email: "bob@example.net" }],
  }));

let revokedKeyPromise: Promise<SignedFixture> | undefined;
export const revokedKey = (): Promise<SignedFixture> =>
  (revokedKeyPromise ??= (async () => {
    const keys = await createKey({ userIDs: [{ name: "Revoked User", email: "revoked@example.com" }] });
    const signature = await signDetached(keys, MESSAGE);
    const revoked = await openpgp.revokeKey({ key: keys.privateKey, format: "armored" });
    return {
      keys: {
        ...keys,
        publicKey: revoked.publicKey,
        publicKeyObject: await openpgp.readKey({ armoredKey: revoked.publicKey }),
      },
      signature,
      message: MESSAGE,
    };
  })());

let revokedSubkeyPromise: Promise<SignedFixture> | undefined;
export const revokedSubkey = (): Promise<SignedFixture> =>
  (revokedSubkeyPromise ??= (async () => {
    const keys = await createKey({
      userIDs: [{ name: "Revoked Subkey", email: "revoked-subkey@example.com" }],
      subkeys: [{ sign: true }],
    });
    const signature = await signDetached(keys, MESSAGE);

    const primary = keys.privateKey;
    const signingSubkey = primary.getSubkeys()[0];
    if (!signingSubkey) throw new Error("fixture: expected signing subkey");
    const revoked = await signingSubkey.revoke(primary.keyPacket as openpgp.SecretKeyPacket);
    primary.subkeys = primary.subkeys.map((subkey) =>
      subkey.getKeyID().equals(revoked.getKeyID()) ? revoked : subkey,
    );

    const publicKey = primary.toPublic().armor();
    return {
      keys: {
        ...keys,
        publicKey,
        publicKeyObject: await openpgp.readKey({ armoredKey: publicKey }),
      },
      signature,
      message: MESSAGE,
    };
  })());

let expiredKeyPromise: Promise<SignedFixture> | undefined;
export const expiredKey = (): Promise<SignedFixture> =>
  (expiredKeyPromise ??= (async () => {
    const createdAt = new Date("2020-01-01T00:00:00Z");
    const keys = await createKey({
      userIDs: [{ name: "Expired User", email: "expired@example.com" }],
      date: createdAt,
      keyExpirationTime: 60 * 60 * 24,
    });
    const signature = await signDetached(keys, MESSAGE, new Date(createdAt.getTime() + 1000));
    return { keys, signature, message: MESSAGE };
  })());

/** 由 GnuPG 生成的有效 detached signature，覆盖 echo -n + 非 textmode 的精确字节语义（含 CRLF）。 */
export const GPG_MESSAGE = "gpg exact bytes\nwith crlf\r\nend";
export const GPG_FINGERPRINT = "DF13A1333A251AE6346A53937A3114C30E8C3CFE";
export const GPG_KEY = `-----BEGIN PGP PUBLIC KEY BLOCK-----

mDMEawu0ShYJKwYBBAHaRw8BAQdAZF2XDoLc4Bc3mbpczudfzTE2wQ1XEMhhth6Q
sgGDeOS0JUdQRyBGaXh0dXJlIDxncGctZml4dHVyZUBleGFtcGxlLmNvbT6IkAQT
FgoAOBYhBN8ToTM6JRrmNGpTk3oxFMMOjDz+BQJrC7RKAhsDBQsJCAcCBhUKCQgL
AgQWAgMBAh4BAheAAAoJEHoxFMMOjDz+xr8A/33eoohYL4LVs6YlwWaHaX6JDpv5
jGBIMm/+ZBTppLD0AQCvjcwURl8nMK4mHLImbqdC12rXYBUfmoQB6vCwgNEaCA==
=SXGZ
-----END PGP PUBLIC KEY BLOCK-----`;
export const GPG_SIGNATURE = `-----BEGIN PGP SIGNATURE-----

iHUEABYKAB0WIQTfE6EzOiUa5jRqU5N6MRTDDow8/gUCawu0SgAKCRB6MRTDDow8
/gHzAQDHCqi/zpaUGv8vUPmHK7KeLxfzq8vP4xfyff7Mq5usFgD/TYik5jnu8T3F
c/EdFDv/5HCuZCy013ps4orrEIbhQwg=
=lJaQ
-----END PGP SIGNATURE-----`;

/** 由 GnuPG 生成：key 不过期，但 detached signature 带 1 天有效期，已于 2020-01-02 过期。 */
export const EXPIRED_SIGNATURE_MESSAGE = "expired signature payload";
export const EXPIRED_SIGNATURE_FINGERPRINT = "20DD078B2F900706DDA5BFA9B3FF5EBE60A152AA";
export const EXPIRED_SIGNATURE_KEY = `-----BEGIN PGP PUBLIC KEY BLOCK-----

mDMEXgvhABYJKwYBBAHaRw8BAQdAkIPd9Wa5RwDs7aFhCByL3IkuRMOa61LM30a6
DUxGLU20JUV4cGlyZWQgU2lnIDxleHBpcmVkLXNpZ0BleGFtcGxlLmNvbT6IkAQT
FgoAOBYhBCDdB4svkAcG3aW/qbP/Xr5goVKqBQJeC+EAAhsDBQsJCAcCBhUKCQgL
AgQWAgMBAh4BAheAAAoJELP/Xr5goVKqDQMBAKSWZ4AKIYTcWoKHFjIxFOhLNhAW
g7UYQfu7zIqi3fakAPkBJ0mh1BpspBlQJ2oK4pgb0TRTaT3cZ4tgf6R/Ew1CDg==
=IT5X
-----END PGP PUBLIC KEY BLOCK-----`;
export const EXPIRED_SIGNATURE = `-----BEGIN PGP SIGNATURE-----

iHsEABYKACMWIQQg3QeLL5AHBt2lv6mz/16+YKFSqgUCXgvhAAWDAAFRgAAKCRCz
/16+YKFSqu5WAQDJ8xheQisMq56rdwu3clnXHOXZWFKwuRIPY5nkO6uAuAD/cpuB
dMAkNGJUsfB4M6bW2EnIFQoTDSE09wMhwWe9YQQ=
=q8Cb
-----END PGP SIGNATURE-----`;
