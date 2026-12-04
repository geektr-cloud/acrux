import { Hono } from "hono";
import { generateSignedCookie } from "hono/cookie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAuthSession } from "./session";

const SECRET = "acrux-auth-session-test-secret-0123456789";
const COOKIE_NAME = "__Host-acrux_session";
const IDENTITY = "passkey:root";
const MAX_AGE = 60;
const NOW_MS = 1_800_000_000_000;
const NOW_SECONDS = NOW_MS / 1000;
const EXP_SECONDS = NOW_SECONDS + MAX_AGE;

const createApp = (maxAge = MAX_AGE) => {
  const session = createAuthSession({ secret: SECRET, maxAge });
  const app = new Hono();
  app.post("/set", async (c) => {
    await session.set(c, c.req.query("identity") ?? IDENTITY);
    return c.text("set");
  });
  app.get("/get", async (c) => c.json({ identity: (await session.get(c)) ?? null }));
  app.post("/clear", (c) => {
    session.clear(c);
    return c.text("cleared");
  });
  return app;
};

const cookiePair = (response: Response): string => {
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) throw new Error("expected a Set-Cookie header");
  return setCookie.split(";")[0] ?? "";
};

const issueSession = async (app: Hono, identity = IDENTITY) => {
  const response = await app.request(`http://localhost/set?identity=${encodeURIComponent(identity)}`, {
    method: "POST",
  });
  expect(response.status).toBe(200);
  return { response, cookie: cookiePair(response) };
};

const readSession = async (app: Hono, cookie?: string): Promise<string | null> => {
  const response = await app.request("http://localhost/get", {
    headers: cookie ? { cookie } : undefined,
  });
  const body = (await response.json()) as { identity: string | null };
  return body.identity;
};

const signCookie = async (value: string, secret = SECRET): Promise<string> => {
  const cookie = await generateSignedCookie(COOKIE_NAME, value, secret, {
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return cookie.split(";")[0] ?? "";
};

const sessionPayload = (cookie: string): string => {
  const prefix = `${COOKIE_NAME}=`;
  if (!cookie.startsWith(prefix)) throw new Error(`unexpected cookie: ${cookie}`);
  const signedValue = decodeURIComponent(cookie.slice(prefix.length));
  return signedValue.slice(0, signedValue.lastIndexOf("."));
};

describe("AuthSession s2 cookies", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW_MS);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sets a hardened s2 cookie and reads its identity", async () => {
    const app = createApp();
    const { response, cookie } = await issueSession(app);

    expect(sessionPayload(cookie)).toBe(`s2.${NOW_SECONDS}.${EXP_SECONDS}.${IDENTITY}`);
    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${COOKIE_NAME}=`);
    expect(setCookie).toContain(`Max-Age=${MAX_AGE}`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).not.toContain("Domain=");
    expect(await readSession(app, cookie)).toBe(IDENTITY);
  });

  it("rejects a tampered payload and a signature from another secret", async () => {
    const app = createApp();
    const { cookie } = await issueSession(app);
    const prefix = `${COOKIE_NAME}=`;
    const tampered = decodeURIComponent(cookie.slice(prefix.length)).replace(IDENTITY, "passkey:attacker");

    expect(await readSession(app, `${prefix}${encodeURIComponent(tampered)}`)).toBeNull();
    const wrongSecret = await signCookie(`s2.${NOW_SECONDS}.${EXP_SECONDS}.${IDENTITY}`, "wrong-secret");
    expect(await readSession(app, wrongSecret)).toBeNull();
  });

  it("rejects the session at exp even when the cookie is still presented", async () => {
    const app = createApp();
    const { cookie } = await issueSession(app);

    vi.setSystemTime(NOW_MS + MAX_AGE * 1000);
    expect(await readSession(app, cookie)).toBeNull();
  });

  it("rejects a correctly signed legacy s1 value", async () => {
    const app = createApp();
    const cookie = await signCookie(`s1.${IDENTITY}`);

    expect(await readSession(app, cookie)).toBeNull();
  });

  it.each([
    "not-a-session",
    `s2.${NOW_SECONDS}.${IDENTITY}`,
    `s2.not-a-number.${EXP_SECONDS}.${IDENTITY}`,
    `s2.${NOW_SECONDS}.not-a-number.${IDENTITY}`,
    `s2.-1.${EXP_SECONDS}.${IDENTITY}`,
    `s2.${NOW_SECONDS}.${NOW_SECONDS}.${IDENTITY}`,
    `s2.${EXP_SECONDS}.${NOW_SECONDS}.${IDENTITY}`,
    `s2.${NOW_SECONDS}.9007199254740992.${IDENTITY}`,
    `s2.${NOW_SECONDS}.${EXP_SECONDS}.`,
    `s3.${NOW_SECONDS}.${EXP_SECONDS}.${IDENTITY}`,
  ])("rejects malformed signed value %s", async (value) => {
    const app = createApp();
    const cookie = await signCookie(value);

    expect(await readSession(app, cookie)).toBeNull();
  });

  it("rejects an unsigned malformed cookie", async () => {
    const app = createApp();

    expect(await readSession(app, `${COOKIE_NAME}=not-a-signed-cookie`)).toBeNull();
  });

  it("preserves every dot in an opaque identity", async () => {
    const app = createApp();
    const identity = "passkey:user.name.with.dots.";
    const { cookie } = await issueSession(app, identity);

    expect(sessionPayload(cookie)).toBe(`s2.${NOW_SECONDS}.${EXP_SECONDS}.${identity}`);
    expect(await readSession(app, cookie)).toBe(identity);
  });

  it("clears the cookie with the same hardened options", async () => {
    const app = createApp();
    const { cookie } = await issueSession(app);
    const response = await app.request("http://localhost/clear", {
      method: "POST",
      headers: { cookie },
    });

    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${COOKIE_NAME}=;`);
    expect(setCookie).toContain("Max-Age=0");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).not.toContain("Domain=");
  });
});
