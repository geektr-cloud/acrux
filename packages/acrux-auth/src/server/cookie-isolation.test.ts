import { Hono } from "hono";
import * as client from "openid-client";
import { describe, expect, it, vi } from "vitest";
import { defineAuthProviders } from "./provider";
import { customOidc } from "./providers/custom";
import { createOidcRoutes } from "./routes";
import { createAuthSession } from "./session";
import { createRequireAuth, createUserPassRoutes } from "./userpass";

const SECRET = "acrux-auth-cookie-isolation-secret-0123456789";
const SESSION_COOKIE = "acrux_test_session";
const TRANSACTION_COOKIE = "acrux_oidc_tx";

const configuration = new client.Configuration(
  {
    issuer: "https://idp.example",
    authorization_endpoint: "https://idp.example/authorize",
    token_endpoint: "https://idp.example/token",
  },
  "client-id",
  "client-secret",
);

const cookieValue = (setCookie: string | null, name: string): string => {
  const pair = setCookie?.split(";")[0] ?? "";
  const prefix = `${name}=`;
  if (!pair.startsWith(prefix)) throw new Error(`expected ${name} cookie, got ${pair}`);
  return pair.slice(prefix.length);
};

const createSessionApp = () => {
  const session = createAuthSession({ secret: SECRET, cookieName: SESSION_COOKIE });
  const app = new Hono().route(
    "/auth",
    createUserPassRoutes({ username: "admin", password: "correct horse", session }),
  );
  app.use("/protected/*", createRequireAuth(session));
  app.get("/protected/secret", (c) => c.json({ ok: true }));
  return app;
};

const createOidcApp = () => {
  const onSuccess = vi.fn(async () => new Response("ok"));
  const provider = customOidc({
    id: "test",
    issuer: "https://idp.example",
    clientId: "client-id",
    clientSecret: "client-secret",
    configuration,
  });
  const app = new Hono().route(
    "/api/auth/oidc",
    createOidcRoutes({
      providers: defineAuthProviders({ test: provider }),
      secret: SECRET,
      transactionCookieName: TRANSACTION_COOKIE,
      onSuccess,
    }),
  );
  return { app, onSuccess };
};

describe("signed cookie domain separation", () => {
  it("rejects an OIDC transaction value renamed as the session cookie", async () => {
    const oidc = createOidcApp();
    const start = await oidc.app.request("http://localhost/api/auth/oidc/test/start");
    const transactionValue = cookieValue(start.headers.get("set-cookie"), TRANSACTION_COOKIE);
    const renamed = `${SESSION_COOKIE}=${transactionValue}`;
    const sessionApp = createSessionApp();

    const me = await sessionApp.request("http://localhost/auth/me", {
      headers: { cookie: renamed },
    });
    expect(await me.json()).toEqual({ authenticated: false });

    const protectedRoute = await sessionApp.request("http://localhost/protected/secret", {
      headers: { cookie: renamed },
    });
    expect(protectedRoute.status).toBe(401);
  });

  it("rejects a session value renamed as the OIDC transaction cookie", async () => {
    const sessionApp = createSessionApp();
    const login = await sessionApp.request("http://localhost/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "admin", password: "correct horse" }),
    });
    const sessionValue = cookieValue(login.headers.get("set-cookie"), SESSION_COOKIE);
    const oidc = createOidcApp();

    const callback = await oidc.app.request("http://localhost/api/auth/oidc/test/callback?code=code&state=state", {
      headers: { cookie: `${TRANSACTION_COOKIE}=${sessionValue}` },
    });

    expect(oidc.onSuccess).not.toHaveBeenCalled();
    expect(callback.status).toBe(302);
    expect(callback.headers.get("location")).toBe("/login?error=oidc_failed");
  });
});
