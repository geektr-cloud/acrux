import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { createAuthSession } from "./session";
import { createUserPassRoutes } from "./userpass";

const SECRET = "acrux-auth-test-secret-0123456789";

const createApp = (options: { publicOrigin?: string } = {}) => {
  const session = createAuthSession({ secret: SECRET, cookieName: "acrux_test_session" });
  const app = new Hono().route(
    "/auth",
    createUserPassRoutes({
      username: "admin",
      password: "correct horse battery staple",
      session,
      ...options,
    }),
  );
  return { app, session };
};

const cookiePair = (response: Response): string => {
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) throw new Error("expected a Set-Cookie header");
  return setCookie.split(";")[0] ?? "";
};

const json = async (response: Response): Promise<unknown> => response.json();

describe("userpass routes", () => {
  it("logs in with correct credentials and sets a hardened signed cookie", async () => {
    const { app } = createApp();
    const response = await app.request("http://localhost/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "admin", password: "correct horse battery staple" }),
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toEqual({ authenticated: true, username: "admin" });

    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("acrux_test_session=");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).toContain("Max-Age=");
  });

  it("reads the session back from /me", async () => {
    const { app } = createApp();
    const login = await app.request("http://localhost/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "admin", password: "correct horse battery staple" }),
    });
    const cookie = cookiePair(login);

    const me = await app.request("http://localhost/auth/me", { headers: { cookie } });
    expect(await json(me)).toEqual({ authenticated: true, username: "admin" });
  });

  it("returns authenticated:false without a session", async () => {
    const { app } = createApp();
    const me = await app.request("http://localhost/auth/me");
    expect(me.status).toBe(200);
    expect(await json(me)).toEqual({ authenticated: false });
  });

  it("rejects wrong or empty credentials with an indistinguishable 401", async () => {
    const { app } = createApp();
    const wrongPassword = await app.request("http://localhost/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "admin", password: "wrong" }),
    });
    const wrongUsername = await app.request("http://localhost/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "nobody", password: "correct horse battery staple" }),
    });
    const empty = await app.request("http://localhost/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "", password: "" }),
    });
    const malformed = await app.request("http://localhost/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "not-json",
    });

    for (const response of [wrongPassword, wrongUsername, empty, malformed]) {
      expect(response.status).toBe(401);
      expect(await json(response)).toEqual({ authenticated: false, error: "Unauthorized" });
    }
  });

  it("requires application/json for login", async () => {
    const { app } = createApp();
    const missing = await app.request("http://localhost/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: "admin", password: "correct horse battery staple" }),
    });
    const textPlain = await app.request("http://localhost/auth/login", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: JSON.stringify({ username: "admin", password: "correct horse battery staple" }),
    });

    for (const response of [missing, textPlain]) {
      expect(response.status).toBe(415);
      expect(await json(response)).toEqual({ error: "Unsupported Media Type" });
    }
  });

  it("enforces same-origin login and logout when Origin is present", async () => {
    const { app } = createApp();
    const credentials = JSON.stringify({
      username: "admin",
      password: "correct horse battery staple",
    });

    const blockedLogin = await app.request("http://localhost/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://evil.example" },
      body: credentials,
    });
    expect(blockedLogin.status).toBe(403);
    expect(await json(blockedLogin)).toEqual({ error: "Forbidden" });

    const blockedLogout = await app.request("http://localhost/auth/logout", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect(blockedLogout.status).toBe(403);
    expect(blockedLogout.headers.get("set-cookie")).toBeNull();

    const allowedLogin = await app.request("http://localhost/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://localhost" },
      body: credentials,
    });
    expect(allowedLogin.status).toBe(200);
    expect(await json(allowedLogin)).toEqual({ authenticated: true, username: "admin" });
  });

  it("accepts the configured publicOrigin behind a reverse proxy", async () => {
    const { app } = createApp({ publicOrigin: "https://public.example" });
    const credentials = JSON.stringify({
      username: "admin",
      password: "correct horse battery staple",
    });

    const login = await app.request("http://internal.local/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://public.example" },
      body: credentials,
    });
    expect(login.status).toBe(200);
    expect(await json(login)).toEqual({ authenticated: true, username: "admin" });

    const logout = await app.request("http://internal.local/auth/logout", {
      method: "POST",
      headers: { cookie: cookiePair(login), origin: "https://public.example" },
    });
    expect(logout.status).toBe(200);
    expect(await json(logout)).toEqual({ authenticated: false });
  });

  it("rejects an invalid publicOrigin at startup", () => {
    expect(() => createApp({ publicOrigin: "not a url" })).toThrow();
  });

  it("clears the session on logout", async () => {
    const { app } = createApp();
    const login = await app.request("http://localhost/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "admin", password: "correct horse battery staple" }),
    });
    const cookie = cookiePair(login);

    const logout = await app.request("http://localhost/auth/logout", {
      method: "POST",
      headers: { cookie },
    });
    expect(await json(logout)).toEqual({ authenticated: false });
    expect(logout.headers.get("set-cookie")).toContain("Max-Age=0");

    const me = await app.request("http://localhost/auth/me");
    expect(await json(me)).toEqual({ authenticated: false });
  });
});
