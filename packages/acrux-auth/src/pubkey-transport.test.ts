import { afterEach, describe, expect, it, vi } from "vitest";
import type { PubKeyPasskeyRegisterRequest, ResolvedPubKey } from "./pubkey-types";
import {
  getPubKeyPasskeyKeys,
  PubKeyPasskeyRequestError,
  refreshPubKeyPasskeyKeys,
  registerPubKeyPasskey,
} from "./pubkey-transport";

const resolvedKey: ResolvedPubKey = {
  fingerprint: "0123456789ABCDEF0123456789ABCDEF01234567",
  armoredKey: "-----BEGIN PGP PUBLIC KEY BLOCK-----\n-----END PGP PUBLIC KEY BLOCK-----",
  suggested_usernames: ["alice"],
};

const registerRequest: PubKeyPasskeyRegisterRequest = {
  fingerprint: resolvedKey.fingerprint,
  message: "0190:alice:credential-id:credential-public-key",
  signature: "-----BEGIN PGP SIGNATURE-----\n-----END PGP SIGNATURE-----",
  credential: { id: "credential-id", public_key: "credential-public-key" },
};

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const stubFetch = (implementation: () => Response | Promise<Response>) => {
  const fetchMock = vi.fn(async () => await implementation());
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const expectStatus = async (promise: Promise<unknown>, status: number): Promise<void> => {
  const caught = await promise.catch((error: unknown) => error);
  expect(caught).toBeInstanceOf(PubKeyPasskeyRequestError);
  expect((caught as PubKeyPasskeyRequestError).status).toBe(status);
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getPubKeyPasskeyKeys", () => {
  it("loads and validates the current response shape", async () => {
    const fetchMock = stubFetch(() => jsonResponse({ status: "ready", keys: [resolvedKey] }));

    await expect(getPubKeyPasskeyKeys()).resolves.toEqual({ status: "ready", keys: [resolvedKey] });
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/pubkey/keys", {
      credentials: "same-origin",
      headers: { accept: "application/json" },
    });
  });

  it("keeps legacy array responses and drops malformed key entries", async () => {
    stubFetch(() => jsonResponse([resolvedKey, { fingerprint: "incomplete" }]));

    await expect(getPubKeyPasskeyKeys()).resolves.toEqual({ keys: [resolvedKey] });
  });

  it("supports a same-origin base path override", async () => {
    const fetchMock = stubFetch(() => jsonResponse({ status: "loading", keys: [] }));

    await getPubKeyPasskeyKeys({ basePath: "/custom/pubkey/" });
    expect(fetchMock).toHaveBeenCalledWith("/custom/pubkey/keys", expect.any(Object));
  });

  it.each([404, 503])("exposes HTTP %s as a structured status", async (status) => {
    stubFetch(() => jsonResponse({ error: "unavailable" }, status));
    await expectStatus(getPubKeyPasskeyKeys(), status);
  });

  it("propagates network failures without converting them to HTTP errors", async () => {
    const networkError = new TypeError("fetch failed");
    const fetchMock = vi.fn(async () => {
      throw networkError;
    });
    vi.stubGlobal("fetch", fetchMock);

    const caught = await getPubKeyPasskeyKeys().catch((error: unknown) => error);
    expect(caught).toBe(networkError);
    expect(caught).not.toBeInstanceOf(PubKeyPasskeyRequestError);
  });

  it("rejects malformed JSON with the successful HTTP status", async () => {
    stubFetch(() => new Response("{not json", { status: 200 }));
    await expectStatus(getPubKeyPasskeyKeys(), 200);
  });

  it.each([null, {}, { status: "pending", keys: [] }, { status: "ready" }, { status: "ready", keys: {} }])(
    "rejects malformed key response data: %j",
    async (body) => {
      stubFetch(() => jsonResponse(body));
      await expectStatus(getPubKeyPasskeyKeys(), 200);
    },
  );
});

describe("refreshPubKeyPasskeyKeys", () => {
  it("posts to refresh and returns the validated snapshot", async () => {
    const fetchMock = stubFetch(() => jsonResponse({ status: "ready", keys: [resolvedKey] }));

    await expect(refreshPubKeyPasskeyKeys()).resolves.toEqual({ status: "ready", keys: [resolvedKey] });
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/pubkey/refresh", {
      method: "POST",
      credentials: "same-origin",
    });
  });

  it.each([404, 403, 502])("exposes refresh HTTP %s", async (status) => {
    stubFetch(() => jsonResponse({ error: "refresh failed" }, status));
    await expectStatus(refreshPubKeyPasskeyKeys(), status);
  });
});

describe("registerPubKeyPasskey", () => {
  it("posts the proof and validates registered and id", async () => {
    const fetchMock = stubFetch(() => jsonResponse({ registered: true, id: "credential-id" }));

    await expect(registerPubKeyPasskey(registerRequest)).resolves.toEqual({
      registered: true,
      id: "credential-id",
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/pubkey/register", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(registerRequest),
    });
  });

  it("serializes optional registration metadata at the top level", async () => {
    const fetchMock = stubFetch(() => jsonResponse({ registered: true, id: "credential-id" }));
    const request: PubKeyPasskeyRegisterRequest = {
      ...registerRequest,
      metadata: {
        aaguid: "00000000-0000-0000-0000-000000000000",
        fmt: "none",
        counter: 0,
        transports: ["internal"],
        backup_eligible: false,
        backed_up: false,
        device_type: "singleDevice",
      },
    };

    await registerPubKeyPasskey(request);

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/pubkey/register", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
    });
  });

  it.each([403, 409, 410, 503])("exposes register HTTP %s", async (status) => {
    stubFetch(() => jsonResponse({ error: "registration failed" }, status));
    await expectStatus(registerPubKeyPasskey(registerRequest), status);
  });

  it("rejects malformed successful JSON", async () => {
    stubFetch(() => new Response("{not json", { status: 200 }));
    await expectStatus(registerPubKeyPasskey(registerRequest), 200);
  });

  it.each([
    null,
    {},
    { registered: false, id: "credential-id" },
    { registered: true },
    { registered: true, id: "" },
    { registered: true, id: 42 },
  ])("rejects malformed register response data: %j", async (body) => {
    stubFetch(() => jsonResponse(body));
    await expectStatus(registerPubKeyPasskey(registerRequest), 200);
  });
});
