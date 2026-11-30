import { describe, expect, it, vi } from "vitest";
import { alice, bob } from "./fixtures";
import { createPubKeyResolver } from "./resolver";

const armorResponse = (armor: string): Response =>
  new Response(armor, { status: 200, headers: { "content-type": "text/plain" } });

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("createPubKeyResolver", () => {
  it("starts resolving immediately, exposes loading, and singleflights concurrent refreshes", async () => {
    const fixture = await alice();
    const gate = deferred<Response>();
    const fetchImpl = vi.fn(() => gate.promise) as unknown as typeof fetch;

    const resolver = createPubKeyResolver("https://keys.example.test/alice.asc", { fetch: fetchImpl });
    expect(resolver.status).toBe("loading");
    expect(resolver.list()).toEqual([]);

    const first = resolver.refresh();
    const second = resolver.refresh();
    expect(first).toBe(second);

    gate.resolve(armorResponse(fixture.publicKey));
    await first;

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(resolver.status).toBe("ready");
    expect(resolver.error).toBeUndefined();
    expect(resolver.list().map((key) => key.fingerprint)).toEqual([fixture.fingerprint]);
    expect(resolver.get(fixture.fingerprint)?.fingerprint).toBe(fixture.fingerprint);
    expect(resolver.get(fixture.fingerprint.slice(-16))).toBeUndefined();
  });

  it("does not resolve until ensureStarted when autoStart is false", async () => {
    const fixture = await alice();
    const gate = deferred<Response>();
    const fetchImpl = vi.fn(() => gate.promise) as unknown as typeof fetch;

    const resolver = createPubKeyResolver("https://keys.example.test/alice.asc", {
      fetch: fetchImpl,
      autoStart: false,
    });

    await Promise.resolve();
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(resolver.status).toBe("loading");

    resolver.ensureStarted();
    const initial = resolver.refresh();
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    gate.resolve(armorResponse(fixture.publicKey));
    await initial;

    expect(resolver.status).toBe("ready");
    expect(resolver.list().map((key) => key.fingerprint)).toEqual([fixture.fingerprint]);
  });

  it("runs ensureStarted at most once and still allows manual refresh", async () => {
    const fixture = await alice();
    const gates = [deferred<Response>(), deferred<Response>()];
    let call = 0;
    const fetchImpl = vi.fn(() => {
      const gate = gates[call];
      call += 1;
      if (!gate) throw new Error("unexpected fetch");
      return gate.promise;
    }) as unknown as typeof fetch;

    const resolver = createPubKeyResolver("https://keys.example.test/alice.asc", {
      fetch: fetchImpl,
      autoStart: false,
    });

    resolver.ensureStarted();
    resolver.ensureStarted();
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    const initial = resolver.refresh();
    gates[0]?.resolve(armorResponse(fixture.publicKey));
    await initial;

    resolver.ensureStarted();
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    const manual = resolver.refresh();
    gates[1]?.resolve(armorResponse(fixture.publicKey));
    await manual;
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("shares an in-flight promise between ensureStarted and manual refresh", async () => {
    const fixture = await alice();
    const gate = deferred<Response>();
    const fetchImpl = vi.fn(() => gate.promise) as unknown as typeof fetch;

    const resolver = createPubKeyResolver("https://keys.example.test/alice.asc", {
      fetch: fetchImpl,
      autoStart: false,
    });

    const manual = resolver.refresh();
    resolver.ensureStarted();
    expect(resolver.refresh()).toBe(manual);
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    gate.resolve(armorResponse(fixture.publicKey));
    await manual;
    expect(resolver.status).toBe("ready");
  });

  it("does not auto-retry after an ensureStarted failure, but manual refresh recovers", async () => {
    const fixture = await alice();
    let call = 0;
    const fetchImpl = vi.fn(async () => {
      call += 1;
      if (call === 1) throw new Error("offline");
      return armorResponse(fixture.publicKey);
    }) as unknown as typeof fetch;

    const resolver = createPubKeyResolver("https://keys.example.test/alice.asc", {
      fetch: fetchImpl,
      autoStart: false,
    });

    resolver.ensureStarted();
    const initial = resolver.refresh();
    await expect(initial).rejects.toMatchObject({ code: "fetch-failed" });
    expect(resolver.status).toBe("error");

    resolver.ensureStarted();
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    await resolver.refresh();
    expect(resolver.status).toBe("ready");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(resolver.error).toBeUndefined();
  });

  it("keeps startup failures readable without throwing", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;

    const resolver = createPubKeyResolver("https://keys.example.test/alice.asc", { fetch: fetchImpl });
    await expect(resolver.refresh()).rejects.toMatchObject({ code: "fetch-failed" });

    expect(resolver.status).toBe("error");
    expect(resolver.error?.message).toMatch(/Failed to fetch/);
    expect(resolver.list()).toEqual([]);
  });

  it("replaces the cache atomically after a successful refresh", async () => {
    const [aliceKey, bobKey] = await Promise.all([alice(), bob()]);
    const first = deferred<Response>();
    const second = deferred<Response>();
    let call = 0;
    const fetchImpl = vi.fn(() => (call++ === 0 ? first.promise : second.promise)) as unknown as typeof fetch;

    const resolver = createPubKeyResolver("https://keys.example.test/key.asc", { fetch: fetchImpl });
    first.resolve(armorResponse(aliceKey.publicKey));
    await resolver.refresh();
    expect(resolver.list().map((key) => key.fingerprint)).toEqual([aliceKey.fingerprint]);

    const refreshing = resolver.refresh();
    second.resolve(armorResponse(bobKey.publicKey));
    await refreshing;

    expect(resolver.list().map((key) => key.fingerprint)).toEqual([bobKey.fingerprint]);
    expect(resolver.get(aliceKey.fingerprint)).toBeUndefined();
  });

  it("retains the last successful cache when refresh fails", async () => {
    const fixture = await alice();
    let fail = false;
    const fetchImpl = vi.fn(async () => {
      if (fail) throw new Error("boom");
      return armorResponse(fixture.publicKey);
    }) as unknown as typeof fetch;

    const resolver = createPubKeyResolver("https://keys.example.test/alice.asc", { fetch: fetchImpl });
    await resolver.refresh();
    expect(resolver.status).toBe("ready");

    fail = true;
    await expect(resolver.refresh()).rejects.toMatchObject({ code: "fetch-failed" });

    expect(resolver.status).toBe("error");
    expect(resolver.error?.message).toMatch(/Failed to fetch/);
    expect(resolver.list().map((key) => key.fingerprint)).toEqual([fixture.fingerprint]);
  });

  it("clears the error after a later successful refresh", async () => {
    const fixture = await alice();
    let fail = true;
    const fetchImpl = vi.fn(async () => {
      if (fail) throw new Error("boom");
      return armorResponse(fixture.publicKey);
    }) as unknown as typeof fetch;

    const resolver = createPubKeyResolver("https://keys.example.test/alice.asc", { fetch: fetchImpl });
    await expect(resolver.refresh()).rejects.toMatchObject({ code: "fetch-failed" });
    expect(resolver.status).toBe("error");

    fail = false;
    await resolver.refresh();

    expect(resolver.status).toBe("ready");
    expect(resolver.error).toBeUndefined();
    expect(resolver.list().map((key) => key.fingerprint)).toEqual([fixture.fingerprint]);
  });

  it("does not share state between resolver instances", async () => {
    const [aliceKey, bobKey] = await Promise.all([alice(), bob()]);
    const aliceFetch = vi.fn(async () => armorResponse(aliceKey.publicKey)) as unknown as typeof fetch;
    const failingFetch = vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;

    const aliceResolver = createPubKeyResolver("https://keys.example.test/alice.asc", { fetch: aliceFetch });
    const failingResolver = createPubKeyResolver("https://keys.example.test/bob.asc", { fetch: failingFetch });

    await aliceResolver.refresh();
    await expect(failingResolver.refresh()).rejects.toMatchObject({ code: "fetch-failed" });

    expect(aliceResolver.status).toBe("ready");
    expect(aliceResolver.list().map((key) => key.fingerprint)).toEqual([aliceKey.fingerprint]);
    expect(failingResolver.status).toBe("error");
    expect(failingResolver.list()).toEqual([]);
    expect(bobKey.fingerprint).not.toBe(aliceKey.fingerprint);
  });

  it("returns defensive copies from list() and get()", async () => {
    const fixture = await alice();
    const fetchImpl = vi.fn(async () => armorResponse(fixture.publicKey)) as unknown as typeof fetch;
    const resolver = createPubKeyResolver("https://keys.example.test/alice.asc", { fetch: fetchImpl });
    await resolver.refresh();

    const listed = resolver.list();
    listed[0]?.suggested_usernames.push("mutated");
    expect(resolver.list()[0]?.suggested_usernames).not.toContain("mutated");

    const found = resolver.get(fixture.fingerprint);
    found?.suggested_usernames.push("mutated");
    expect(resolver.get(fixture.fingerprint)?.suggested_usernames).not.toContain("mutated");
  });
});
