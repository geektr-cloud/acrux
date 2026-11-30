import { cose, isoBase64URL, isoCBOR } from "@simplewebauthn/server/helpers";
import { describe, expect, it } from "vitest";
import {
  createPasskeyCredentialCollection,
  createPasskeyCredentialStore,
  PasskeyCredentialConflictError,
} from "./passkey";

const CREDENTIAL_ID = "ZXhpc3RpbmctY3JlZGVudGlhbA";

const cosePublicKey = (fill: number): string =>
  isoBase64URL.fromBuffer(
    isoCBOR.encode(
      new Map<number, number | Uint8Array>([
        [cose.COSEKEYS.kty, cose.COSEKTY.EC2],
        [cose.COSEKEYS.alg, cose.COSEALG.ES256],
        [cose.COSEKEYS.crv, cose.COSECRV.P256],
        [cose.COSEKEYS.x, new Uint8Array(32).fill(fill)],
        [cose.COSEKEYS.y, new Uint8Array(32).fill(fill + 1)],
      ]),
    ),
  );

const PUBLIC_KEY = cosePublicKey(1);
const OTHER_PUBLIC_KEY = cosePublicKey(5);

describe("passkey credential store", () => {
  it("starts empty and accepts runtime credentials", () => {
    const store = createPasskeyCredentialStore();
    expect(store.list()).toEqual([]);

    const added = store.add({ id: CREDENTIAL_ID, publicKey: PUBLIC_KEY });

    expect(added).toEqual({
      id: CREDENTIAL_ID,
      publicKey: isoBase64URL.toBuffer(PUBLIC_KEY),
      counter: 0,
    });
    expect(store.list()).toEqual([added]);
  });

  it("seeds multiple static credentials in order", () => {
    const store = createPasskeyCredentialStore(
      { id: CREDENTIAL_ID, publicKey: PUBLIC_KEY },
      { id: "c2Vjb25k", publicKey: OTHER_PUBLIC_KEY },
    );

    expect(store.list().map((credential) => credential.id)).toEqual([CREDENTIAL_ID, "c2Vjb25k"]);
  });

  it("skips undefined seeds from optional env configuration", () => {
    const store = createPasskeyCredentialStore(undefined, {
      id: CREDENTIAL_ID,
      publicKey: PUBLIC_KEY,
    });

    expect(store.list().map((credential) => credential.id)).toEqual([CREDENTIAL_ID]);
  });

  it("treats the same id and public key as idempotent", () => {
    const store = createPasskeyCredentialStore();
    const first = store.add({ id: CREDENTIAL_ID, publicKey: PUBLIC_KEY });
    const second = store.add({ id: CREDENTIAL_ID, publicKey: PUBLIC_KEY });

    expect(second).toEqual(first);
    expect(store.list()).toHaveLength(1);
  });

  it("rejects the same id with a different public key", () => {
    const store = createPasskeyCredentialStore({ id: CREDENTIAL_ID, publicKey: PUBLIC_KEY });

    let error: unknown;
    try {
      store.add({ id: CREDENTIAL_ID, publicKey: OTHER_PUBLIC_KEY });
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(PasskeyCredentialConflictError);
    expect((error as PasskeyCredentialConflictError).code).toBe("PASSKEY_CREDENTIAL_CONFLICT");
    expect((error as PasskeyCredentialConflictError).id).toBe(CREDENTIAL_ID);
    expect(store.list()).toHaveLength(1);
    expect(store.list()[0]?.id).toBe(CREDENTIAL_ID);
  });

  it("validates static seeds and runtime adds with the same base64url / COSE rules", () => {
    expect(() => createPasskeyCredentialStore({ id: "A", publicKey: PUBLIC_KEY })).toThrow();
    expect(() => createPasskeyCredentialStore({ id: CREDENTIAL_ID, publicKey: "AQID" })).toThrow();

    const store = createPasskeyCredentialStore();
    expect(() => store.add({ id: "not base64url", publicKey: PUBLIC_KEY })).toThrow();
    expect(() => store.add({ id: CREDENTIAL_ID, publicKey: `${PUBLIC_KEY}=` })).toThrow();
    expect(store.list()).toEqual([]);
  });

  it("returns copies so callers cannot mutate stored credentials", () => {
    const store = createPasskeyCredentialStore({ id: CREDENTIAL_ID, publicKey: PUBLIC_KEY });
    const listed = store.list();
    const first = listed[0];
    if (!first) throw new Error("expected credential");
    first.publicKey[0] = 0;
    first.id = "mutated";

    expect(store.list()[0]?.id).toBe(CREDENTIAL_ID);
    expect(store.list()[0]?.publicKey).toEqual(isoBase64URL.toBuffer(PUBLIC_KEY));
  });

  it("exposes a collection alias for the same factory", () => {
    expect(createPasskeyCredentialCollection).toBe(createPasskeyCredentialStore);
  });
});
