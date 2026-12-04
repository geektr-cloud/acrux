import { cose, isoBase64URL, isoCBOR } from "@simplewebauthn/server/helpers";
import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";
import {
  buildPubKeyCredentialProofMessage,
  buildPubKeyProofMessage,
  parsePubKeyCredentialProofMessage,
  parsePubKeyProofMessage,
  PUBKEY_PROOF_MESSAGE_MAX_LENGTH,
  PUBKEY_PROOF_USERNAME_MAX_LENGTH,
  type PubKeyProofMode,
} from "../../pubkey-proof";
import type { PasskeyRegistrationMetadata } from "../../passkey-metadata";
import type { ResolvedPubKey } from "../../pubkey-types";
import { alice, bob, signDetached, type KeyFixture } from "../pubkey/fixtures";
import { createPubKeyResolver, type PubKeyResolver, type PubKeyResolverStatus } from "../pubkey/resolver";
import { resolvePubKey } from "../pubkey/resolve";
import { createPasskeyCredentialStore, type PasskeyCredentialStore } from "../passkey/store";
import {
  createPubKeyPasskeyRoutes,
  type PubKeyPasskeyCompleteRegistration,
  type PubKeyPasskeyKeysResponse,
  type PubKeyPasskeyRegisterRequest,
} from "./routes";

const CREDENTIAL_ID = "cmVnaXN0ZXJlZC1jcmVkZW50aWFs";
const SECOND_CREDENTIAL_ID = "c2Vjb25kLWNyZWRlbnRpYWw";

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

const CREDENTIAL_PUBLIC_KEY = cosePublicKey(1);
const SECOND_CREDENTIAL_PUBLIC_KEY = cosePublicKey(3);

const registrationMetadata = {
  aaguid: "00000000-0000-0000-0000-000000000000",
  fmt: "none",
  counter: 7,
  transports: ["internal", "hybrid"],
  backup_eligible: true,
  backed_up: true,
  device_type: "multiDevice",
} satisfies PasskeyRegistrationMetadata;

interface Fixtures {
  aliceKey: KeyFixture;
  bobKey: KeyFixture;
  aliceResolved: ResolvedPubKey;
  bobResolved: ResolvedPubKey;
}

let fixturesPromise: Promise<Fixtures> | undefined;

const fixtures = (): Promise<Fixtures> =>
  (fixturesPromise ??= (async () => {
    const [aliceKey, bobKey] = await Promise.all([alice(), bob()]);
    const [aliceKeys, bobKeys] = await Promise.all([
      resolvePubKey(aliceKey.publicKey),
      resolvePubKey(bobKey.publicKey),
    ]);
    const aliceResolved = aliceKeys[0];
    const bobResolved = bobKeys[0];
    if (!aliceResolved || !bobResolved) throw new Error("fixture: expected one resolved key per public key");
    return { aliceKey, bobKey, aliceResolved, bobResolved };
  })());

const copyKey = (key: ResolvedPubKey): ResolvedPubKey => ({
  ...key,
  suggested_usernames: [...key.suggested_usernames],
});

/** 真实 resolver：内联两把 key，await 其启动解析后即为 ready。 */
const realResolver = async (): Promise<PubKeyResolver> => {
  const { aliceKey, bobKey } = await fixtures();
  const resolver = createPubKeyResolver(`${aliceKey.publicKey}\n${bobKey.publicKey}`);
  await resolver.refresh();
  return resolver;
};

const stubResolver = (options: {
  keys?: ResolvedPubKey[];
  status?: PubKeyResolverStatus;
  error?: Error;
}): PubKeyResolver => {
  const keys = options.keys ?? [];
  const status = options.status ?? (keys.length > 0 ? "ready" : "error");

  return {
    get status() {
      return status;
    },
    error: options.error,
    list: () => keys.map(copyKey),
    get: (fingerprint) => {
      const normalized = fingerprint.replace(/\s+/g, "").toUpperCase();
      const found = keys.find((key) => key.fingerprint === normalized);
      return found ? copyKey(found) : undefined;
    },
    ensureStarted: () => undefined,
    refresh: async () => keys.map(copyKey),
  };
};

const createApp = async (
  options: {
    resolver?: PubKeyResolver;
    store?: PasskeyCredentialStore;
    publicOrigin?: string;
    proofMode?: PubKeyProofMode;
  } = {},
) => {
  const resolver = options.resolver ?? (await realResolver());
  const store = options.store ?? createPasskeyCredentialStore();
  const app = new Hono().route(
    "/proof",
    createPubKeyPasskeyRoutes({
      resolver,
      store,
      publicOrigin: options.publicOrigin,
      proofMode: options.proofMode,
    }),
  );
  return { app, resolver, store };
};

const createCompletionApp = async (
  completeRegistration: PubKeyPasskeyCompleteRegistration,
  options: {
    resolver?: PubKeyResolver;
    publicOrigin?: string;
    proofMode?: PubKeyProofMode;
  } = {},
) => {
  const resolver = options.resolver ?? (await realResolver());
  const app = new Hono().route(
    "/proof",
    createPubKeyPasskeyRoutes({
      resolver,
      completeRegistration,
      publicOrigin: options.publicOrigin,
      proofMode: options.proofMode,
    }),
  );
  return { app, resolver };
};

const endpoint = (path: string): string => `http://localhost/proof${path}`;

const post = async (
  app: Hono,
  path: string,
  init: { origin?: string; body?: string; contentType?: string | null } = {},
): Promise<Response> =>
  await app.request(endpoint(path), {
    method: "POST",
    headers: {
      ...(init.origin ? { origin: init.origin } : {}),
      ...(init.body === undefined || init.contentType === null
        ? {}
        : { "content-type": init.contentType ?? "application/json" }),
    },
    ...(init.body === undefined ? {} : { body: init.body }),
  });

const postJson = (
  app: Hono,
  path: string,
  body: unknown,
  init: { origin?: string; contentType?: string | null } = {},
): Promise<Response> => post(app, path, { ...init, body: typeof body === "string" ? body : JSON.stringify(body) });

const uuidv7 = (timestamp = Date.now()): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let remaining = BigInt(timestamp);
  for (let index = 5; index >= 0; index -= 1) {
    bytes[index] = Number(remaining & 0xffn);
    remaining >>= 8n;
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

const createProof = async (
  key: KeyFixture,
  overrides: {
    uuid?: string;
    username?: string;
    credential?: { id: string; public_key: string };
    fingerprint?: string;
    signedMessage?: string;
    signature?: string;
  } = {},
): Promise<{ body: PubKeyPasskeyRegisterRequest; message: string }> => {
  const credential = overrides.credential ?? { id: CREDENTIAL_ID, public_key: CREDENTIAL_PUBLIC_KEY };
  let message = overrides.signedMessage;
  if (message === undefined) {
    const baseUuid = uuidv7();
    // 非法输入用例只替换共享 builder 的字段，不再维护第二套消息拼接规则。
    message = buildPubKeyProofMessage(baseUuid, "alice", credential)
      .replace(baseUuid, overrides.uuid ?? baseUuid)
      .replace("alice", overrides.username ?? "alice");
  }
  const signature = overrides.signature ?? (await signDetached(key, message));

  return {
    body: {
      fingerprint: overrides.fingerprint ?? key.fingerprint,
      message,
      signature,
      credential,
    },
    message,
  };
};

const createCredentialProof = async (
  key: KeyFixture,
  overrides: {
    uuid?: string;
    credential?: { id: string; public_key: string };
    fingerprint?: string;
    signedMessage?: string;
    signature?: string;
  } = {},
): Promise<{ body: PubKeyPasskeyRegisterRequest; message: string }> => {
  const credential = overrides.credential ?? { id: CREDENTIAL_ID, public_key: CREDENTIAL_PUBLIC_KEY };
  let message = overrides.signedMessage;
  if (message === undefined) {
    const baseUuid = uuidv7();
    message = buildPubKeyCredentialProofMessage(baseUuid, credential).replace(baseUuid, overrides.uuid ?? baseUuid);
  }
  const signature = overrides.signature ?? (await signDetached(key, message));

  return {
    body: {
      fingerprint: overrides.fingerprint ?? key.fingerprint,
      message,
      signature,
      credential,
    },
    message,
  };
};

const register = async (app: Hono, key: KeyFixture, overrides: Parameters<typeof createProof>[1] = {}) => {
  const { body } = await createProof(key, overrides);
  return postJson(app, "/register", body);
};

const registerCredentialOnly = async (
  app: Hono,
  key: KeyFixture,
  overrides: Parameters<typeof createCredentialProof>[1] = {},
) => {
  const { body } = await createCredentialProof(key, overrides);
  return postJson(app, "/register", body);
};

describe("pubkey passkey GET /keys", () => {
  it("lists status, fingerprints, armor and suggested usernames", async () => {
    const { app } = await createApp();
    const response = await app.request(endpoint("/keys"));
    const body = (await response.json()) as PubKeyPasskeyKeysResponse;
    const { aliceResolved, bobResolved } = await fixtures();

    expect(response.status).toBe(200);
    expect(body.status).toBe("ready");
    expect(body.keys.map((key) => key.fingerprint)).toEqual(
      expect.arrayContaining([aliceResolved.fingerprint, bobResolved.fingerprint]),
    );
    for (const key of body.keys) {
      expect(key.armoredKey).toContain("BEGIN PGP PUBLIC KEY BLOCK");
      expect(key.suggested_usernames.length).toBeGreaterThan(0);
    }
  });

  it("never exposes resolver errors or stack traces", async () => {
    const resolver = stubResolver({ status: "error", error: new Error("SECRET_RESOLVER_FAILURE") });
    const { app } = await createApp({ resolver });
    const response = await app.request(endpoint("/keys"));
    const text = await response.text();

    expect(response.status).toBe(200);
    expect(JSON.parse(text)).toEqual({ status: "error", keys: [] });
    expect(text).not.toContain("SECRET_RESOLVER_FAILURE");
    expect(text).not.toContain("Error:");
  });
});

describe("pubkey passkey POST /refresh", () => {
  it("replaces the cache and returns the latest snapshot", async () => {
    const { aliceKey, bobKey } = await fixtures();
    let current = aliceKey.publicKey;
    const fetchImpl = vi.fn(
      async () => new Response(current, { status: 200, headers: { "content-type": "text/plain" } }),
    ) as unknown as typeof fetch;
    const resolver = createPubKeyResolver("https://keys.example.test/key.asc", { fetch: fetchImpl });
    await resolver.refresh();
    const { app } = await createApp({ resolver });

    current = bobKey.publicKey;
    const response = await post(app, "/refresh");
    const body = (await response.json()) as PubKeyPasskeyKeysResponse;

    expect(response.status).toBe(200);
    expect(body.status).toBe("ready");
    expect(body.keys.map((key) => key.fingerprint)).toEqual([bobKey.fingerprint]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("keeps the old cache after a failed refresh and returns a generic 502", async () => {
    const { aliceKey } = await fixtures();
    let fail = false;
    const fetchImpl = vi.fn(async () => {
      if (fail) throw new Error("SECRET_REFRESH_FAILURE");
      return new Response(aliceKey.publicKey, { status: 200 });
    }) as unknown as typeof fetch;
    const resolver = createPubKeyResolver("https://keys.example.test/key.asc", { fetch: fetchImpl });
    await resolver.refresh();
    const { app } = await createApp({ resolver });

    fail = true;
    const response = await post(app, "/refresh");
    const text = await response.text();

    expect(response.status).toBe(502);
    expect(JSON.parse(text)).toEqual({ error: "Key refresh failed" });
    expect(text).not.toContain("SECRET_REFRESH_FAILURE");

    const keys = await app.request(endpoint("/keys"));
    const body = (await keys.json()) as PubKeyPasskeyKeysResponse;
    expect(body.status).toBe("error");
    expect(body.keys.map((key) => key.fingerprint)).toEqual([aliceKey.fingerprint]);

    // 刷新失败只让 status 变 error；旧缓存仍应继续支持注册验签。
    const registered = await register(app, aliceKey);
    expect(registered.status).toBe(200);
  });

  it("requires same-origin when an Origin header is present", async () => {
    const { app } = await createApp({ publicOrigin: "https://acrux.example.com" });

    const crossOrigin = await post(app, "/refresh", { origin: "https://evil.example" });
    const sameOrigin = await post(app, "/refresh", { origin: "https://acrux.example.com" });

    expect(crossOrigin.status).toBe(403);
    expect(sameOrigin.status).toBe(200);
  });
});

describe("pubkey passkey POST /register", () => {
  it("accepts a legacy request without metadata and registers the signed credential", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp();
    const credential = { id: CREDENTIAL_ID, public_key: CREDENTIAL_PUBLIC_KEY };

    const response = await register(app, aliceKey, { username: "alice:work", credential });
    const text = await response.text();

    expect(response.status).toBe(200);
    expect(JSON.parse(text)).toEqual({ registered: true, id: CREDENTIAL_ID });
    expect(text).not.toContain("alice:work");
    expect(response.headers.getSetCookie()).toEqual([]);

    const records = store.list();
    expect(records).toHaveLength(1);
    expect(records[0]?.id).toBe(CREDENTIAL_ID);
    expect(records[0]?.publicKey).toEqual(isoBase64URL.toBuffer(CREDENTIAL_PUBLIC_KEY));
  });

  it("accepts valid optional metadata without changing the proof or stored credential", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp();
    const { body } = await createProof(aliceKey);

    const response = await postJson(app, "/register", { ...body, metadata: registrationMetadata });
    const singleDevice = await postJson(app, "/register", {
      ...body,
      metadata: {
        aaguid: "00000000-0000-0000-0000-000000000000",
        fmt: "none",
        counter: 0,
        backup_eligible: false,
        backed_up: false,
        device_type: "singleDevice",
      },
    });
    const nonRfcAaguid = await postJson(app, "/register", {
      ...body,
      metadata: { ...registrationMetadata, aaguid: "d548826e-79b4-db40-a3d8-11116f7e8349" },
    });

    expect(response.status).toBe(200);
    expect(singleDevice.status).toBe(200);
    expect(nonRfcAaguid.status).toBe(200);
    expect(await response.json()).toEqual({ registered: true, id: CREDENTIAL_ID });
    expect(store.list()).toHaveLength(1);
    expect(store.list()[0]?.publicKey).toEqual(isoBase64URL.toBuffer(CREDENTIAL_PUBLIC_KEY));
  });

  it("rejects malformed metadata and inconsistent backup flags", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp();
    const { body } = await createProof(aliceKey);
    const invalidMetadata: unknown[] = [
      { ...registrationMetadata, aaguid: "not-a-uuid" },
      { ...registrationMetadata, fmt: "" },
      { ...registrationMetadata, fmt: "x".repeat(65) },
      { ...registrationMetadata, counter: -1 },
      { ...registrationMetadata, counter: 4_294_967_296 },
      { ...registrationMetadata, transports: Array.from({ length: 17 }, () => "usb") },
      { ...registrationMetadata, transports: [""] },
      { ...registrationMetadata, transports: ["x".repeat(65)] },
      { ...registrationMetadata, extra: true },
      { ...registrationMetadata, backup_eligible: false, backed_up: true, device_type: "singleDevice" },
      { ...registrationMetadata, backup_eligible: false, backed_up: false, device_type: "multiDevice" },
      { ...registrationMetadata, backup_eligible: true, backed_up: false, device_type: "singleDevice" },
    ];

    for (const metadata of invalidMetadata) {
      const response = await postJson(app, "/register", { ...body, metadata });
      expect(response.status).toBe(400);
    }

    const nestedMetadata = await postJson(app, "/register", {
      ...body,
      credential: { ...body.credential, metadata: registrationMetadata },
    });
    expect(nestedMetadata.status).toBe(400);
    expect(store.list()).toEqual([]);
  });

  it("is idempotent for the same id and public key", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp();
    const firstProof = await createProof(aliceKey, { uuid: uuidv7() });
    const secondProof = await createProof(aliceKey, { uuid: uuidv7() });

    const first = await postJson(app, "/register", firstProof.body);
    const second = await postJson(app, "/register", secondProof.body);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(await second.json()).toEqual({ registered: true, id: CREDENTIAL_ID });
    expect(store.list()).toHaveLength(1);
  });

  it("returns 409 for the same id with a different public key", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp();

    const first = await register(app, aliceKey, {
      credential: { id: CREDENTIAL_ID, public_key: CREDENTIAL_PUBLIC_KEY },
    });
    const second = await register(app, aliceKey, {
      credential: { id: CREDENTIAL_ID, public_key: SECOND_CREDENTIAL_PUBLIC_KEY },
    });
    const text = await second.text();

    expect(first.status).toBe(200);
    expect(second.status).toBe(409);
    expect(JSON.parse(text)).toEqual({ error: "Conflict" });
    expect(text).not.toContain(SECOND_CREDENTIAL_PUBLIC_KEY);
    expect(store.list()).toHaveLength(1);
    expect(store.list()[0]?.publicKey).toEqual(isoBase64URL.toBuffer(CREDENTIAL_PUBLIC_KEY));
  });

  it("rejects cross-origin requests", async () => {
    const { aliceKey } = await fixtures();
    const { app } = await createApp({ publicOrigin: "https://acrux.example.com" });
    const { body } = await createProof(aliceKey);

    const crossOrigin = await postJson(app, "/register", body, { origin: "https://evil.example" });
    expect(crossOrigin.status).toBe(403);

    const sameOrigin = await postJson(app, "/register", body, { origin: "https://acrux.example.com" });
    expect(sameOrigin.status).toBe(200);
  });

  it("requires application/json", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp();
    const { body } = await createProof(aliceKey);

    const withoutContentType = await postJson(app, "/register", body, { contentType: null });
    const textPlain = await postJson(app, "/register", body, { contentType: "text/plain" });

    expect(withoutContentType.status).toBe(415);
    expect(textPlain.status).toBe(415);
    expect(store.list()).toEqual([]);
  });

  it("rejects malformed bodies with a client error", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp();
    const { body } = await createProof(aliceKey);

    const cases: unknown[] = [
      "{not json",
      "[]",
      { ...body, signature: undefined },
      { ...body, extra: true },
      { ...body, credential: { id: CREDENTIAL_ID } },
      { ...body, fingerprint: "" },
      { ...body, message: 42 },
      { ...body, message: `${body.message}${"x".repeat(PUBKEY_PROOF_MESSAGE_MAX_LENGTH)}` },
    ];

    for (const candidate of cases) {
      const response = await postJson(app, "/register", candidate);
      expect(response.status).toBe(400);
    }
    expect(store.list()).toEqual([]);
  });

  it("rejects oversized request bodies", async () => {
    const { aliceKey } = await fixtures();
    const { app } = await createApp();
    const { body } = await createProof(aliceKey);

    const response = await postJson(app, "/register", { ...body, signature: "x".repeat(70_000) });
    expect(response.status).toBe(413);
  });

  it("rejects malformed UUIDv7 and timestamps outside the window", async () => {
    const { aliceKey } = await fixtures();
    const { app } = await createApp();

    const canonical = uuidv7();
    const versionFour = `${canonical.slice(0, 14)}4${canonical.slice(15)}`;
    const invalidVariant = `${canonical.slice(0, 19)}c${canonical.slice(20)}`;

    const invalidUuidCases = [canonical.replaceAll("-", ""), versionFour, invalidVariant];
    for (const uuid of invalidUuidCases) {
      const response = await register(app, aliceKey, { uuid });
      expect(response.status).toBe(400);
    }

    const stale = await register(app, aliceKey, { uuid: uuidv7(Date.now() - 6 * 60_000) });
    const future = await register(app, aliceKey, { uuid: uuidv7(Date.now() + 2 * 60_000) });
    expect(stale.status).toBe(410);
    expect(future.status).toBe(410);
  });

  it("accepts a timestamp just inside the five minute window", async () => {
    const { aliceKey } = await fixtures();
    const { app } = await createApp();

    const response = await register(app, aliceKey, { uuid: uuidv7(Date.now() - 4 * 60_000) });
    expect(response.status).toBe(200);
  });

  it("rejects empty, newline-containing and oversized usernames", async () => {
    const { aliceKey } = await fixtures();
    const { app } = await createApp();

    const empty = await register(app, aliceKey, { username: "" });
    const newline = await register(app, aliceKey, { username: "alice\nwork" });
    const oversized = await register(app, aliceKey, {
      username: "a".repeat(PUBKEY_PROOF_USERNAME_MAX_LENGTH + 1),
    });

    expect(empty.status).toBe(400);
    expect(newline.status).toBe(400);
    expect(oversized.status).toBe(400);
  });

  it("binds the message to the submitted credential id and public key", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp();

    const signedCredential = { id: CREDENTIAL_ID, public_key: CREDENTIAL_PUBLIC_KEY };
    const signedMessage = buildPubKeyProofMessage(uuidv7(), "alice", signedCredential);
    const signature = await signDetached(aliceKey, signedMessage);

    const wrongId = await postJson(app, "/register", {
      fingerprint: aliceKey.fingerprint,
      message: signedMessage,
      signature,
      credential: { id: SECOND_CREDENTIAL_ID, public_key: CREDENTIAL_PUBLIC_KEY },
    });
    const wrongKey = await postJson(app, "/register", {
      fingerprint: aliceKey.fingerprint,
      message: signedMessage,
      signature,
      credential: { id: CREDENTIAL_ID, public_key: SECOND_CREDENTIAL_PUBLIC_KEY },
    });

    expect(wrongId.status).toBe(401);
    expect(wrongKey.status).toBe(401);
    expect(store.list()).toEqual([]);
  });

  it("rejects signatures over a different message", async () => {
    const { aliceKey } = await fixtures();
    const { app } = await createApp();
    const { body } = await createProof(aliceKey);
    const signature = await signDetached(aliceKey, "another message");

    const response = await postJson(app, "/register", { ...body, signature });
    expect(response.status).toBe(401);
  });

  it("rejects a fingerprint that did not sign the message", async () => {
    const { aliceKey, bobKey } = await fixtures();
    const { app } = await createApp();
    const { body } = await createProof(aliceKey);

    const mismatch = await postJson(app, "/register", { ...body, fingerprint: bobKey.fingerprint });
    const unknown = await postJson(app, "/register", { ...body, fingerprint: "0".repeat(40) });

    expect(mismatch.status).toBe(401);
    expect(unknown.status).toBe(401);
  });

  it("maps malformed OpenPGP fingerprint and signature input to 400", async () => {
    const { aliceKey } = await fixtures();
    const { app } = await createApp();
    const { body } = await createProof(aliceKey);

    const badFingerprint = await postJson(app, "/register", { ...body, fingerprint: "not-a-fingerprint" });
    const badSignature = await postJson(app, "/register", { ...body, signature: "not-a-signature" });

    expect(badFingerprint.status).toBe(400);
    expect(badSignature.status).toBe(400);
  });

  it("returns 503 only when no cached key is available", async () => {
    const { aliceKey } = await fixtures();
    const { body } = await createProof(aliceKey);

    const loading = await createApp({ resolver: stubResolver({ status: "loading" }) });
    const errorWithoutCache = await createApp({ resolver: stubResolver({ status: "error" }) });
    const readyWithoutCache = await createApp({ resolver: stubResolver({ status: "ready" }) });

    expect((await postJson(loading.app, "/register", body)).status).toBe(503);
    expect((await postJson(errorWithoutCache.app, "/register", body)).status).toBe(503);
    expect((await postJson(readyWithoutCache.app, "/register", body)).status).toBe(503);
  });

  it("verifies against the old cache while the resolver is loading or errored", async () => {
    const { aliceKey, aliceResolved } = await fixtures();
    const { body } = await createProof(aliceKey);

    const loadingWithCache = await createApp({
      resolver: stubResolver({ keys: [aliceResolved], status: "loading" }),
    });
    const errorWithCache = await createApp({
      resolver: stubResolver({ keys: [aliceResolved], status: "error", error: new Error("offline") }),
    });

    const whileLoading = await postJson(loadingWithCache.app, "/register", body);
    const whileErrored = await postJson(errorWithCache.app, "/register", body);

    expect(whileLoading.status).toBe(200);
    expect(whileErrored.status).toBe(200);
    expect(loadingWithCache.store.list()).toHaveLength(1);
    expect(errorWithCache.store.list()).toHaveLength(1);
  });

  it("maps invalid credential encoding to 400 without touching the store", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp();

    const invalidPublicKey = await register(app, aliceKey, {
      credential: { id: CREDENTIAL_ID, public_key: "AQID" },
    });
    const invalidId = await register(app, aliceKey, {
      credential: { id: "not base64url", public_key: CREDENTIAL_PUBLIC_KEY },
    });

    expect(invalidPublicKey.status).toBe(400);
    expect(invalidId.status).toBe(400);
    expect(store.list()).toEqual([]);
  });
});

describe("pubkey passkey registration completion", () => {
  it("awaits completion and passes the converted credential, metadata and parsed proof from the verified request", async () => {
    const { aliceKey } = await fixtures();
    let notifyStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      notifyStarted = resolve;
    });
    let finish!: () => void;
    const gate = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const completeRegistration = vi.fn<PubKeyPasskeyCompleteRegistration>(async () => {
      notifyStarted();
      await gate;
      return "registered";
    });
    const { app } = await createCompletionApp(completeRegistration);
    const { body, message } = await createProof(aliceKey, { username: "root" });

    let settled = false;
    const pending = postJson(app, "/register", { ...body, metadata: registrationMetadata }).then((response) => {
      settled = true;
      return response;
    });
    await started;

    expect(settled).toBe(false);
    expect(completeRegistration).toHaveBeenCalledTimes(1);
    expect(completeRegistration.mock.calls[0]?.[0]).toEqual({
      credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY },
      metadata: registrationMetadata,
      proof: parsePubKeyProofMessage(message, body.credential),
    });
    expect(completeRegistration.mock.calls[0]?.[0].proof).toMatchObject({ username: "root" });

    finish();
    const response = await pending;
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ registered: true, id: CREDENTIAL_ID });
  });

  it("maps conflict and forbidden completion results without exposing implementation details", async () => {
    const { aliceKey } = await fixtures();
    const cases = [
      { result: "conflict" as const, status: 409, error: "Conflict" },
      { result: "forbidden" as const, status: 403, error: "Forbidden" },
    ];

    for (const testCase of cases) {
      const completeRegistration = vi.fn<PubKeyPasskeyCompleteRegistration>(async () => testCase.result);
      const { app } = await createCompletionApp(completeRegistration);
      const response = await register(app, aliceKey);

      expect(response.status).toBe(testCase.status);
      expect(await response.json()).toEqual({ error: testCase.error });
      expect(completeRegistration).toHaveBeenCalledTimes(1);
    }
  });

  it("maps thrown and rejected completion failures to a generic 500", async () => {
    const { aliceKey } = await fixtures();
    const failures: PubKeyPasskeyCompleteRegistration[] = [
      async () => {
        throw new Error("SECRET_COMPLETION_REJECTION");
      },
      () => {
        throw new Error("SECRET_COMPLETION_THROW");
      },
    ];

    for (const completeRegistration of failures) {
      const { app } = await createCompletionApp(completeRegistration);
      const response = await register(app, aliceKey);
      const text = await response.text();

      expect(response.status).toBe(500);
      expect(JSON.parse(text)).toEqual({ error: "Internal Server Error" });
      expect(text).not.toContain("SECRET_COMPLETION");
    }
  });

  it("does not call completion when request, proof, signature or credential validation fails", async () => {
    const { aliceKey } = await fixtures();
    const completeRegistration = vi.fn<PubKeyPasskeyCompleteRegistration>(async () => "registered");
    const { app } = await createCompletionApp(completeRegistration, {
      publicOrigin: "https://acrux.example.com",
    });
    const { body } = await createProof(aliceKey);
    const malformedProof = await createProof(aliceKey, { uuid: "not-a-uuid" });
    const invalidCose = await createProof(aliceKey, {
      credential: { id: CREDENTIAL_ID, public_key: "AQID" },
    });
    const invalidId = await createProof(aliceKey, {
      credential: { id: "not base64url", public_key: CREDENTIAL_PUBLIC_KEY },
    });

    const malformedMetadata = await postJson(app, "/register", {
      ...body,
      metadata: { ...registrationMetadata, counter: -1 },
    });
    const badProof = await postJson(app, "/register", malformedProof.body);
    const badSignature = await postJson(app, "/register", {
      ...body,
      signature: await signDetached(aliceKey, "another message"),
    });
    const badCose = await postJson(app, "/register", invalidCose.body);
    const badId = await postJson(app, "/register", invalidId.body);
    const crossOrigin = await postJson(app, "/register", body, { origin: "https://evil.example" });

    expect(malformedMetadata.status).toBe(400);
    expect(badProof.status).toBe(400);
    expect(badSignature.status).toBe(401);
    expect(badCose.status).toBe(400);
    expect(badId.status).toBe(400);
    expect(crossOrigin.status).toBe(403);
    expect(completeRegistration).not.toHaveBeenCalled();
  });

  it("omits absent metadata and lets the host complete an idempotent replay", async () => {
    const { aliceKey } = await fixtures();
    const completeRegistration = vi.fn<PubKeyPasskeyCompleteRegistration>(async () => "registered");
    const { app } = await createCompletionApp(completeRegistration);
    const { body, message } = await createProof(aliceKey);

    const first = await postJson(app, "/register", body);
    const replay = await postJson(app, "/register", body);

    expect(first.status).toBe(200);
    expect(replay.status).toBe(200);
    expect(completeRegistration).toHaveBeenCalledTimes(2);
    const expected = {
      credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY },
      proof: parsePubKeyProofMessage(message, body.credential),
    };
    expect(completeRegistration.mock.calls.map(([input]) => input)).toEqual([expected, expected]);
    for (const [input] of completeRegistration.mock.calls) {
      expect(input).not.toHaveProperty("metadata");
    }
  });

  it("passes a parsed credential-only proof without inventing a username", async () => {
    const { aliceKey } = await fixtures();
    const completeRegistration = vi.fn<PubKeyPasskeyCompleteRegistration>(async () => "registered");
    const { app } = await createCompletionApp(completeRegistration, { proofMode: "credential-only" });
    const { body, message } = await createCredentialProof(aliceKey);

    const response = await postJson(app, "/register", body);

    expect(response.status).toBe(200);
    const input = completeRegistration.mock.calls[0]?.[0];
    expect(input?.proof).toEqual(parsePubKeyCredentialProofMessage(message, body.credential));
    expect(input?.proof).not.toHaveProperty("username");
  });

  it("requires exactly one of store and completeRegistration at runtime and type level", () => {
    const resolver = stubResolver({ keys: [] });
    const store = createPasskeyCredentialStore();
    const completeRegistration = vi.fn<PubKeyPasskeyCompleteRegistration>(async () => "registered");

    expect(() => {
      // @ts-expect-error 注册目的地必须二选一，不能缺省。
      createPubKeyPasskeyRoutes({ resolver });
    }).toThrow("exactly one of store or completeRegistration");
    expect(() => {
      // @ts-expect-error store 与 completeRegistration 类型上互斥。
      createPubKeyPasskeyRoutes({ resolver, store, completeRegistration });
    }).toThrow("exactly one of store or completeRegistration");
  });
});

describe("pubkey passkey credential-only proof mode", () => {
  it("registers a credential-only proof and returns the same result", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp({ proofMode: "credential-only" });

    const response = await registerCredentialOnly(app, aliceKey);
    const text = await response.text();

    expect(response.status).toBe(200);
    expect(JSON.parse(text)).toEqual({ registered: true, id: CREDENTIAL_ID });
    expect(store.list().map((credential) => credential.id)).toEqual([CREDENTIAL_ID]);
  });

  it("rejects a legacy username proof in credential-only mode", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp({ proofMode: "credential-only" });

    const response = await register(app, aliceKey, { username: "alice" });

    expect(response.status).toBe(401);
    expect(store.list()).toEqual([]);
  });

  it("keeps the legacy username proof as the default mode", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp();

    const legacy = await register(app, aliceKey);
    const credentialOnly = await registerCredentialOnly(app, aliceKey, {
      credential: { id: SECOND_CREDENTIAL_ID, public_key: SECOND_CREDENTIAL_PUBLIC_KEY },
    });

    expect(legacy.status).toBe(200);
    expect(credentialOnly.status).toBe(400);
    expect(store.list().map((credential) => credential.id)).toEqual([CREDENTIAL_ID]);
  });

  it("binds the credential-only message to the submitted credential and time window", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp({ proofMode: "credential-only" });
    const { body, message } = await createCredentialProof(aliceKey);

    const wrongId = await postJson(app, "/register", {
      ...body,
      credential: { id: SECOND_CREDENTIAL_ID, public_key: CREDENTIAL_PUBLIC_KEY },
    });
    const wrongKey = await postJson(app, "/register", {
      ...body,
      credential: { id: CREDENTIAL_ID, public_key: SECOND_CREDENTIAL_PUBLIC_KEY },
    });
    const stale = await registerCredentialOnly(app, aliceKey, {
      uuid: uuidv7(Date.now() - 6 * 60_000),
    });
    const future = await registerCredentialOnly(app, aliceKey, {
      uuid: uuidv7(Date.now() + 2 * 60_000),
    });
    const signature = await signDetached(aliceKey, message);

    const replay = await postJson(app, "/register", { ...body, signature });

    expect(wrongId.status).toBe(401);
    expect(wrongKey.status).toBe(401);
    expect(stale.status).toBe(410);
    expect(future.status).toBe(410);
    expect(replay.status).toBe(200);
    expect(store.list()).toHaveLength(1);
  });

  it("rejects malformed UUIDv7 in credential-only mode", async () => {
    const { aliceKey } = await fixtures();
    const { app, store } = await createApp({ proofMode: "credential-only" });
    const canonical = uuidv7();
    const versionFour = `${canonical.slice(0, 14)}4${canonical.slice(15)}`;
    const invalidVariant = `${canonical.slice(0, 19)}c${canonical.slice(20)}`;

    for (const uuid of [canonical.replaceAll("-", ""), versionFour, invalidVariant]) {
      const response = await registerCredentialOnly(app, aliceKey, { uuid });
      expect(response.status).toBe(400);
    }
    expect(store.list()).toEqual([]);
  });

  it("rejects an unknown proof mode at startup", () => {
    expect(() =>
      createPubKeyPasskeyRoutes({
        resolver: stubResolver({ keys: [] }),
        store: createPasskeyCredentialStore(),
        proofMode: "credential" as PubKeyProofMode,
      }),
    ).toThrow();
  });
});
