import { describe, expect, it } from "vitest";
import { PubKeyError } from "./errors";
import { alice, bob } from "./fixtures";
import { resolvePubKey } from "./resolve";

const urlOf = (input: RequestInfo | URL): string =>
  typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

const createFetch = (respond: (url: string) => Response | Promise<Response>) => {
  const calls: string[] = [];
  const fetchImpl = (async (input: RequestInfo | URL) => {
    const url = urlOf(input);
    calls.push(url);
    return respond(url);
  }) as typeof fetch;
  return { fetchImpl, calls };
};

const armorResponse = (armor: string): Response =>
  new Response(armor, { status: 200, headers: { "content-type": "text/plain" } });

const binaryResponse = (bytes: Uint8Array): Response => new Response(bytes as unknown as BodyInit);

const concatBytes = (...chunks: Uint8Array[]): Uint8Array => {
  const body = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.byteLength, 0));
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
};

describe("resolvePubKey inline and HTTPS sources", () => {
  it("parses a single armored key and aggregates UID names plus email local-parts", async () => {
    const fixture = await alice();
    const keys = await resolvePubKey(fixture.publicKey);

    expect(keys).toHaveLength(1);
    expect(keys[0]).toMatchObject({
      fingerprint: fixture.fingerprint,
      suggested_usernames: ["alice", "Alice Example", "Alice Work"],
    });
    expect(keys[0]?.armoredKey).toContain("-----BEGIN PGP PUBLIC KEY BLOCK-----");
    expect(keys[0]?.fingerprint).toMatch(/^[0-9A-F]{40}$/);
  });

  it("parses multiple armored key blocks in one inline source", async () => {
    const [aliceKey, bobKey] = await Promise.all([alice(), bob()]);
    const keys = await resolvePubKey(`${aliceKey.publicKey}\n${bobKey.publicKey}`);

    expect(keys.map((key) => key.fingerprint).sort()).toEqual([aliceKey.fingerprint, bobKey.fingerprint].sort());
  });

  it("fetches an HTTPS armored key", async () => {
    const fixture = await alice();
    const { fetchImpl, calls } = createFetch(() => armorResponse(fixture.publicKey));

    const keys = await resolvePubKey("https://keys.example.test/alice.asc", { fetch: fetchImpl });

    expect(calls).toEqual(["https://keys.example.test/alice.asc"]);
    expect(keys[0]?.fingerprint).toBe(fixture.fingerprint);
  });

  it("fetches an HTTPS binary key", async () => {
    const fixture = await alice();
    const { fetchImpl } = createFetch(() => binaryResponse(fixture.publicKeyObject.write()));

    const keys = await resolvePubKey("https://keys.example.test/alice.gpg", { fetch: fetchImpl });

    expect(keys[0]?.fingerprint).toBe(fixture.fingerprint);
    expect(keys[0]?.armoredKey).toContain("-----BEGIN PGP PUBLIC KEY BLOCK-----");
  });

  it("rejects non-HTTPS URLs and empty inputs", async () => {
    await expect(resolvePubKey("http://keys.example.test/alice.gpg")).rejects.toMatchObject({
      code: "invalid-source",
    });
    await expect(resolvePubKey("   ")).rejects.toMatchObject({ code: "invalid-source" });
    await expect(resolvePubKey("not a key source")).rejects.toMatchObject({ code: "invalid-source" });
  });

  it("rejects an empty HTTPS response", async () => {
    const { fetchImpl } = createFetch(() => new Response(new Uint8Array(0)));
    await expect(resolvePubKey("https://keys.example.test/empty.asc", { fetch: fetchImpl })).rejects.toMatchObject({
      code: "no-key",
    });
  });

  it("enforces the response size limit", async () => {
    const { fetchImpl } = createFetch(() => new Response("0123456789", { status: 200 }));
    await expect(
      resolvePubKey("https://keys.example.test/large.asc", { fetch: fetchImpl, maxBytes: 4 }),
    ).rejects.toMatchObject({ code: "too-large" });

    const { fetchImpl: lengthFetch } = createFetch(
      () => new Response("x", { headers: { "content-length": "999999" } }),
    );
    await expect(
      resolvePubKey("https://keys.example.test/large.asc", { fetch: lengthFetch, maxBytes: 100 }),
    ).rejects.toMatchObject({ code: "too-large" });
  });

  it("times out a hanging fetch", async () => {
    const hangingFetch = ((_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      })) as typeof fetch;

    await expect(
      resolvePubKey("https://keys.example.test/slow.asc", { fetch: hangingFetch, timeoutMs: 5 }),
    ).rejects.toMatchObject({ code: "timeout" });
  });
});

describe("resolvePubKey github and gitlab sources", () => {
  it("builds the GitHub .gpg URL, encodes the account, and adds it to suggested usernames", async () => {
    const fixture = await alice();
    const { fetchImpl, calls } = createFetch(() => armorResponse(fixture.publicKey));

    const keys = await resolvePubKey("github:alice+gh", { fetch: fetchImpl });

    expect(calls).toEqual(["https://github.com/alice%2Bgh.gpg"]);
    expect(keys[0]?.suggested_usernames).toEqual(["alice", "Alice Example", "Alice Work", "alice+gh"]);
  });

  it("maps GitHub's explicit no-key placeholder to no-key", async () => {
    const placeholder = `-----BEGIN PGP PUBLIC KEY BLOCK-----
Note: This user hasn't uploaded any GPG keys.


=twTO
-----END PGP PUBLIC KEY BLOCK-----`;
    const { fetchImpl } = createFetch(() => armorResponse(placeholder));

    await expect(resolvePubKey("github:missing", { fetch: fetchImpl })).rejects.toMatchObject({
      code: "no-key",
    });
  });

  it("keeps malformed armor as parse-failed", async () => {
    const malformed = `-----BEGIN PGP PUBLIC KEY BLOCK-----

not-base64!!!
-----END PGP PUBLIC KEY BLOCK-----`;
    const { fetchImpl } = createFetch(() => armorResponse(malformed));

    await expect(resolvePubKey("https://keys.example.test/broken.asc", { fetch: fetchImpl })).rejects.toMatchObject({
      code: "parse-failed",
    });
  });

  it("builds the GitLab .gpg URL", async () => {
    const fixture = await bob();
    const { fetchImpl, calls } = createFetch(() => armorResponse(fixture.publicKey));

    await resolvePubKey("gitlab:alice.gitlab", { fetch: fetchImpl });

    expect(calls).toEqual(["https://gitlab.com/alice.gitlab.gpg"]);
  });

  it("rejects legacy .keys and .pgp suffixes", async () => {
    const { fetchImpl, calls } = createFetch(() => armorResponse(""));

    await expect(resolvePubKey("github:alice.keys", { fetch: fetchImpl })).rejects.toMatchObject({
      code: "invalid-source",
    });
    await expect(resolvePubKey("gitlab:alice.pgp", { fetch: fetchImpl })).rejects.toMatchObject({
      code: "invalid-source",
    });
    expect(calls).toEqual([]);
  });
});

describe("resolvePubKey WKD sources", () => {
  it("tries the advanced URL, falls back to direct on 404, and filters keys by UID email", async () => {
    const [aliceKey, bobKey] = await Promise.all([alice(), bob()]);
    const binary = concatBytes(aliceKey.publicKeyObject.write(), bobKey.publicKeyObject.write());

    const { fetchImpl, calls } = createFetch((url) =>
      url.startsWith("https://openpgpkey.") ? new Response(null, { status: 404 }) : binaryResponse(binary),
    );

    const keys = await resolvePubKey("Alice@Example.COM", { fetch: fetchImpl });

    expect(calls).toHaveLength(2);
    expect(calls[0]).toMatch(
      /^https:\/\/openpgpkey\.example\.com\/\.well-known\/openpgpkey\/example\.com\/hu\/[a-z0-9]{32}\?l=Alice$/,
    );
    expect(calls[1]).toMatch(/^https:\/\/example\.com\/\.well-known\/openpgpkey\/hu\/[a-z0-9]{32}\?l=Alice$/);
    expect(keys.map((key) => key.fingerprint)).toEqual([aliceKey.fingerprint]);
    expect(keys[0]?.suggested_usernames).toEqual(["alice", "Alice Example"]);
  });

  it("does not fall back on server errors", async () => {
    const { fetchImpl, calls } = createFetch(() => new Response(null, { status: 500 }));

    await expect(resolvePubKey("alice@example.com", { fetch: fetchImpl })).rejects.toMatchObject({
      code: "http-error",
      status: 500,
    });
    expect(calls).toHaveLength(1);
  });

  it("rejects a WKD response without the requested UID", async () => {
    const fixture = await bob();
    const { fetchImpl } = createFetch(() => binaryResponse(fixture.publicKeyObject.write()));

    await expect(resolvePubKey("alice@example.com", { fetch: fetchImpl })).rejects.toMatchObject({
      code: "no-key",
    });
  });
});

describe("resolvePubKey keyserver sources", () => {
  it("queries Ubuntu by full fingerprint and verifies the returned primary key", async () => {
    const fixture = await alice();
    const { fetchImpl, calls } = createFetch(() => armorResponse(fixture.publicKey));

    const keys = await resolvePubKey(`ubuntu:${fixture.fingerprint}`, { fetch: fetchImpl });

    expect(calls).toEqual([`https://keyserver.ubuntu.com/pks/lookup?op=get&search=0x${fixture.fingerprint}`]);
    expect(keys[0]?.fingerprint).toBe(fixture.fingerprint);
  });

  it("rejects a keyserver response whose fingerprint does not match", async () => {
    const [aliceKey, bobKey] = await Promise.all([alice(), bob()]);
    const { fetchImpl } = createFetch(() => armorResponse(bobKey.publicKey));

    await expect(resolvePubKey(`ubuntu:${aliceKey.fingerprint}`, { fetch: fetchImpl })).rejects.toMatchObject({
      code: "fingerprint-mismatch",
    });
  });

  it("queries keys.openpgp.org by fingerprint", async () => {
    const fixture = await alice();
    const { fetchImpl, calls } = createFetch(() => armorResponse(fixture.publicKey));

    await resolvePubKey(`openpgp:${fixture.fingerprint}`, { fetch: fetchImpl });

    expect(calls).toEqual([`https://keys.openpgp.org/vks/v1/by-fingerprint/${fixture.fingerprint}`]);
  });

  it("selects the matching primary key by 16-hex long key ID", async () => {
    const [aliceKey, bobKey] = await Promise.all([alice(), bob()]);
    const multiKey = `${bobKey.publicKey}\n${aliceKey.publicKey}`;
    const { fetchImpl, calls } = createFetch(() => armorResponse(multiKey));

    const keys = await resolvePubKey(`openpgp:${aliceKey.keyId}`, { fetch: fetchImpl });

    expect(calls).toEqual([`https://keys.openpgp.org/vks/v1/by-keyid/${aliceKey.keyId}`]);
    expect(keys.map((key) => key.fingerprint)).toEqual([aliceKey.fingerprint]);
  });

  it("rejects 8-hex short key IDs", async () => {
    const fixture = await alice();
    const { fetchImpl, calls } = createFetch(() => armorResponse(fixture.publicKey));

    await expect(resolvePubKey(`openpgp:${fixture.keyId.slice(-8)}`, { fetch: fetchImpl })).rejects.toMatchObject({
      code: "invalid-input",
    });
    expect(calls).toEqual([]);
  });

  it("accepts a full signing-subkey fingerprint and returns its primary key", async () => {
    const [aliceKey, bobKey] = await Promise.all([alice(), bob()]);
    const subkeyFingerprint = aliceKey.publicKeyObject.getSubkeys()[0]?.getFingerprint().toUpperCase();
    expect(subkeyFingerprint).toBeDefined();

    const multiKey = `${bobKey.publicKey}\n${aliceKey.publicKey}`;
    const { fetchImpl, calls } = createFetch(() => armorResponse(multiKey));

    const keys = await resolvePubKey(`openpgp:${subkeyFingerprint}`, { fetch: fetchImpl });

    expect(calls).toEqual([`https://keys.openpgp.org/vks/v1/by-fingerprint/${subkeyFingerprint}`]);
    expect(keys.map((key) => key.fingerprint)).toEqual([aliceKey.fingerprint]);
  });

  it("rejects malformed key IDs", async () => {
    await expect(resolvePubKey("openpgp:not-hex")).rejects.toBeInstanceOf(PubKeyError);
    await expect(resolvePubKey("openpgp:not-hex")).rejects.toMatchObject({ code: "invalid-input" });
  });
});
