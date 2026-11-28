import { Hono } from "hono";
import { generateSignedCookie } from "hono/cookie";
import * as client from "openid-client";
import { describe, expect, it, vi } from "vitest";
import type { AuthProviderDefinition } from "./provider";
import { defineAuthProviders } from "./provider";
import { customOidc } from "./providers/custom";
import type { OidcSuccessContext } from "./routes";
import { createOidcRoutes } from "./routes";

const SECRET = "acrux-auth-oidc-test-secret-0123456789";
const TRANSACTION_COOKIE = "acrux_oidc_tx";

const serverMetadata = {
  issuer: "https://idp.example",
  authorization_endpoint: "https://idp.example/authorize",
  token_endpoint: "https://idp.example/token",
  userinfo_endpoint: "https://idp.example/userinfo",
  response_types_supported: ["code"],
  code_challenge_methods_supported: ["S256"],
} satisfies client.ServerMetadata;

const configuration = new client.Configuration(serverMetadata, "client-id", "client-secret");

const provider = (id: string) =>
  customOidc({
    id,
    issuer: "https://idp.example",
    clientId: "client-id",
    clientSecret: "client-secret",
    configuration,
  });

const createApp = (options: { publicOrigin?: string; errorRedirect?: string } = {}) => {
  const onSuccess = vi.fn(async () => new Response("ok"));
  const app = new Hono().route(
    "/api/auth/oidc",
    createOidcRoutes({
      providers: defineAuthProviders({ test: provider("test"), other: provider("other") }),
      secret: SECRET,
      transactionCookieName: TRANSACTION_COOKIE,
      onSuccess,
      ...options,
    }),
  );
  return { app, onSuccess };
};

const start = async (app: Hono, path = "/api/auth/oidc/test/start?next=/dashboard") => {
  const response = await app.request(`http://localhost${path}`);
  const cookieHeader = response.headers.get("set-cookie") ?? "";
  const location = new URL(response.headers.get("location") ?? "");
  return {
    response,
    cookie: cookieHeader.split(";")[0] ?? "",
    cookieHeader,
    state: location.searchParams.get("state") ?? "",
  };
};

describe("OIDC routes", () => {
  it("exposes only safe provider fields", async () => {
    const { app } = createApp();
    const response = await app.request("http://localhost/api/auth/oidc/providers");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual([
      { id: "test", label: "test" },
      { id: "other", label: "other" },
    ]);
    expect(JSON.stringify(body)).not.toContain("client-secret");
    expect(JSON.stringify(body)).not.toContain("idp.example");
  });

  it("starts with state, S256 PKCE, nonce, explicit redirect_uri and a bound transaction", async () => {
    const { app } = createApp();
    const { response, cookieHeader } = await start(app);

    expect(response.status).toBe(302);
    const location = new URL(response.headers.get("location") ?? "");
    expect(`${location.origin}${location.pathname}`).toBe("https://idp.example/authorize");
    expect(location.searchParams.get("redirect_uri")).toBe("http://localhost/api/auth/oidc/test/callback");
    expect(location.searchParams.get("scope")).toBe("openid profile email");
    expect(location.searchParams.get("state")).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(location.searchParams.get("nonce")).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(location.searchParams.get("code_challenge_method")).toBe("S256");
    expect(location.searchParams.get("code_challenge")).toMatch(/^[A-Za-z0-9_-]{43}$/);

    expect(cookieHeader).toContain(`${TRANSACTION_COOKIE}=`);
    expect(cookieHeader).toContain("HttpOnly");
    expect(cookieHeader).toContain("Secure");
    expect(cookieHeader).toContain("SameSite=Lax");
    expect(cookieHeader).toContain("Path=/");
    expect(cookieHeader).toContain("Max-Age=600");
  });

  it("uses publicOrigin for redirect_uri when configured", async () => {
    const { app } = createApp({ publicOrigin: "https://auth.example.com" });
    const { response } = await start(app, "/api/auth/oidc/test/start");
    const location = new URL(response.headers.get("location") ?? "");

    expect(location.searchParams.get("redirect_uri")).toBe("https://auth.example.com/api/auth/oidc/test/callback");
  });

  it("rejects a mismatched state without invoking onSuccess and deletes the transaction", async () => {
    const { app, onSuccess } = createApp();
    const { cookie } = await start(app);

    const response = await app.request("http://localhost/api/auth/oidc/test/callback?code=code&state=wrong", {
      headers: { cookie },
    });

    expect(onSuccess).not.toHaveBeenCalled();
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login?error=oidc_failed");
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("rejects a missing transaction", async () => {
    const { app, onSuccess } = createApp();
    const response = await app.request("http://localhost/api/auth/oidc/test/callback?code=code&state=anything");

    expect(onSuccess).not.toHaveBeenCalled();
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login?error=oidc_failed");
  });

  it("binds the transaction to its provider", async () => {
    const { app, onSuccess } = createApp();
    const { cookie } = await start(app);

    const response = await app.request("http://localhost/api/auth/oidc/other/callback?code=code&state=anything", {
      headers: { cookie },
    });

    expect(onSuccess).not.toHaveBeenCalled();
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login?error=oidc_failed");
  });

  it("rejects an OIDC transaction that has no nonce", async () => {
    const { app, onSuccess } = createApp();
    const signed = await generateSignedCookie(
      TRANSACTION_COOKIE,
      `tx1.${JSON.stringify({
        provider: "test",
        state: "state",
        codeVerifier: "verifier",
        next: "/",
        iat: Date.now(),
      })}`,
      SECRET,
      { httpOnly: true, secure: true, sameSite: "Lax", path: "/", maxAge: 600 },
    );
    const cookie = signed.split(";")[0] ?? "";

    const response = await app.request("http://localhost/api/auth/oidc/test/callback?code=code&state=state", {
      headers: { cookie },
    });

    expect(onSuccess).not.toHaveBeenCalled();
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login?error=oidc_failed");
  });

  it("does not pass through an authorization error without a valid transaction", async () => {
    const { app, onSuccess } = createApp();
    const response = await app.request(
      "http://localhost/api/auth/oidc/test/callback?error=invalid_scope&error_description=leak",
    );

    expect(onSuccess).not.toHaveBeenCalled();
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login?error=oidc_failed");
  });

  it("passes through a sanitized authorization error description without token exchange", async () => {
    const { app, onSuccess } = createApp();
    const { cookie, state } = await start(app);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    try {
      const description = "  Invalid scope: read & write / 中文  ";
      const response = await app.request(
        `http://localhost/api/auth/oidc/test/callback?error=invalid_scope&error_description=${encodeURIComponent(description)}&state=${encodeURIComponent(state)}`,
        { headers: { cookie } },
      );
      const location = response.headers.get("location") ?? "";

      expect(fetchMock).not.toHaveBeenCalled();
      expect(onSuccess).not.toHaveBeenCalled();
      expect(response.status).toBe(302);
      expect(location).toContain("error=oidc_failed");
      expect(location).toContain("%26");
      expect(location).toContain("%2F");

      const parsed = new URL(location, "http://localhost");
      expect(parsed.pathname).toBe("/login");
      expect(parsed.searchParams.get("error_description")).toBe(description.trim());
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("does not pass through an authorization error description with a mismatched state", async () => {
    const { app, onSuccess } = createApp();
    const { cookie } = await start(app);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    try {
      const response = await app.request(
        "http://localhost/api/auth/oidc/test/callback?error=invalid_scope&error_description=leak&state=wrong",
        { headers: { cookie } },
      );

      expect(fetchMock).not.toHaveBeenCalled();
      expect(onSuccess).not.toHaveBeenCalled();
      expect(response.headers.get("location")).toBe("/login?error=oidc_failed");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("keeps a custom errorRedirect unchanged", async () => {
    const { app } = createApp({ errorRedirect: "/custom-error?reason=oidc" });
    const { cookie, state } = await start(app);

    const response = await app.request(
      `http://localhost/api/auth/oidc/test/callback?error=invalid_scope&error_description=leak&state=${encodeURIComponent(state)}`,
      { headers: { cookie } },
    );

    expect(response.headers.get("location")).toBe("/custom-error?reason=oidc");
  });

  it("strips controls and truncates authorization error descriptions to 512 characters", async () => {
    const { app } = createApp();
    const { cookie, state } = await start(app);
    const raw = `\u0000  hello\nworld${"x".repeat(600)}  `;
    const expected = `helloworld${"x".repeat(502)}`;

    const response = await app.request(
      `http://localhost/api/auth/oidc/test/callback?error=invalid_scope&error_description=${encodeURIComponent(raw)}&state=${encodeURIComponent(state)}`,
      { headers: { cookie } },
    );
    const description = new URL(response.headers.get("location") ?? "", "http://localhost").searchParams.get(
      "error_description",
    );

    expect(description).toBe(expected);
    expect([...(description ?? "")].length).toBe(512);
    expect(description?.includes("\u0000")).toBe(false);
    expect(description?.includes("\n")).toBe(false);
    expect(description?.includes("\u007f")).toBe(false);
  });

  it("keeps the default redirect when an authorization error has no description", async () => {
    const { app, onSuccess } = createApp();
    const { cookie, state } = await start(app);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    try {
      const response = await app.request(
        `http://localhost/api/auth/oidc/test/callback?error=access_denied&state=${encodeURIComponent(state)}`,
        { headers: { cookie } },
      );

      expect(fetchMock).not.toHaveBeenCalled();
      expect(onSuccess).not.toHaveBeenCalled();
      expect(response.headers.get("location")).toBe("/login?error=oidc_failed");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("does not expose token endpoint errors as error_description", async () => {
    const { app, onSuccess } = createApp();
    const { cookie, state } = await start(app);
    const fetchMock = vi.fn(async () =>
      Response.json({ error: "invalid_grant", error_description: "internal token detail" }, { status: 400 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    try {
      const response = await app.request(
        `http://localhost/api/auth/oidc/test/callback?code=code&state=${encodeURIComponent(state)}`,
        { headers: { cookie } },
      );

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(onSuccess).not.toHaveBeenCalled();
      expect(response.status).toBe(302);
      expect(response.headers.get("location")).toBe("/login?error=oidc_failed");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("rejects a transaction older than 600 seconds even if the cookie is still present", async () => {
    const { app, onSuccess } = createApp();
    const signed = await generateSignedCookie(
      TRANSACTION_COOKIE,
      `tx1.${JSON.stringify({
        provider: "test",
        state: "state",
        codeVerifier: "verifier",
        nonce: "nonce",
        next: "/",
        iat: Date.now() - 601_000,
      })}`,
      SECRET,
      { httpOnly: true, secure: true, sameSite: "Lax", path: "/", maxAge: 600 },
    );
    const cookie = signed.split(";")[0] ?? "";

    const response = await app.request("http://localhost/api/auth/oidc/test/callback?code=code&state=state", {
      headers: { cookie },
    });

    expect(onSuccess).not.toHaveBeenCalled();
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login?error=oidc_failed");
  });

  it("does not delete another provider's transaction for an unknown callback provider", async () => {
    const { app, onSuccess } = createApp();
    const { cookie } = await start(app);

    const response = await app.request("http://localhost/api/auth/oidc/unknown/callback?code=code&state=anything", {
      headers: { cookie },
    });

    expect(onSuccess).not.toHaveBeenCalled();
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login?error=oidc_failed");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("exchanges the code with the resolved redirect_uri even when the public origin differs", async () => {
    const onSuccess = vi.fn(async ({ c, identity, next }: OidcSuccessContext) => c.json({ identity, next }));
    const directProvider: AuthProviderDefinition = {
      id: "direct",
      label: "Direct",
      usesOidc: false,
      scopes: ["read"],
      getConfiguration: () => Promise.resolve(configuration),
      resolveIdentity: async () => ({ provider: "direct", subject: "subject-1", emailVerified: false }),
    };
    const app = new Hono().route(
      "/api/auth/oidc",
      createOidcRoutes({
        providers: defineAuthProviders({ direct: directProvider }),
        secret: SECRET,
        transactionCookieName: TRANSACTION_COOKIE,
        publicOrigin: "https://auth.example.com",
        onSuccess,
      }),
    );

    const startResponse = await app.request("http://internal.local/api/auth/oidc/direct/start?next=/dashboard");
    const location = new URL(startResponse.headers.get("location") ?? "");
    const state = location.searchParams.get("state") ?? "";
    const cookie = (startResponse.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
    expect(location.searchParams.get("redirect_uri")).toBe("https://auth.example.com/api/auth/oidc/direct/callback");

    let tokenBody: URLSearchParams | undefined;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      expect(request.url).toBe("https://idp.example/token");
      tokenBody = new URLSearchParams(await request.text());
      return Response.json({ access_token: "access-token", token_type: "bearer", expires_in: 3600 });
    });
    vi.stubGlobal("fetch", fetchMock);

    try {
      const response = await app.request(
        `http://internal.local/api/auth/oidc/direct/callback?code=auth-code&state=${encodeURIComponent(state)}&iss=${encodeURIComponent("https://idp.example")}`,
        { headers: { cookie } },
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
      expect((await response.json()) as { next?: string }).toMatchObject({ next: "/dashboard" });
    } finally {
      vi.unstubAllGlobals();
    }

    expect(tokenBody?.get("redirect_uri")).toBe("https://auth.example.com/api/auth/oidc/direct/callback");
    expect(tokenBody?.get("code")).toBe("auth-code");
    expect(onSuccess).toHaveBeenCalledTimes(1);

    const context = onSuccess.mock.calls[0]?.[0];
    expect(context?.next).toBe("/dashboard");
    expect(context?.identity).toMatchObject({ provider: "direct", subject: "subject-1" });
  });

  it("rejects an empty secret or a redirectUri with query/hash at startup", () => {
    const { onSuccess } = createApp();
    expect(() =>
      createOidcRoutes({
        providers: defineAuthProviders({ test: provider("test") }),
        secret: "",
        onSuccess,
      }),
    ).toThrow("secret is required");

    const invalid = customOidc({
      id: "invalid",
      issuer: "https://idp.example",
      clientId: "client-id",
      clientSecret: "client-secret",
      configuration,
      redirectUri: "https://auth.example.com/callback?next=/",
    });
    expect(() =>
      createOidcRoutes({
        providers: defineAuthProviders({ invalid }),
        secret: SECRET,
        onSuccess,
      }),
    ).toThrow("must not contain query or hash");
  });
});
