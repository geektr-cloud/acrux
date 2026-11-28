import { Hono } from "hono";
import * as client from "openid-client";
import { describe, expect, it } from "vitest";
import type { OidcTokenResponse } from "../provider";
import { defineAuthProviders } from "../provider";
import { createOidcRoutes } from "../routes";
import { cloudflare, cloudflareIssuer } from "./cloudflare";

const ISSUER = "https://team.cloudflareaccess.com/cdn-cgi/access/sso/oidc/client-id";

const metadata = {
  issuer: ISSUER,
  authorization_endpoint: `${ISSUER}/authorization`,
  token_endpoint: `${ISSUER}/token`,
  jwks_uri: `${ISSUER}/jwks`,
  response_types_supported: ["code"],
  code_challenge_methods_supported: ["S256"],
} satisfies client.ServerMetadata;

const configuration = new client.Configuration(metadata, "client-id", "client-secret");

const provider = cloudflare({
  teamDomain: "team.cloudflareaccess.com",
  clientId: "client-id",
  clientSecret: "client-secret",
  configuration,
});

const identityInput = (
  config: client.Configuration,
  claims: client.IDToken | undefined,
  accessToken = "access-token",
) => ({
  config,
  tokens: { access_token: accessToken, token_type: "bearer" } as unknown as OidcTokenResponse,
  claims,
  accessToken,
});

describe("cloudflare provider", () => {
  it("normalizes the Access team domain and builds the exact issuer", () => {
    expect(cloudflareIssuer("team.cloudflareaccess.com", "client-id")).toBe(ISSUER);
    expect(cloudflareIssuer(" https://team.cloudflareaccess.com/ ", "client-id")).toBe(ISSUER);
    expect(() => cloudflareIssuer("https://team.cloudflareaccess.com/path", "client-id")).toThrow("path");
    expect(() => cloudflareIssuer("https://team.cloudflareaccess.com?x=1", "client-id")).toThrow("query");
    expect(() => cloudflareIssuer("http://team.cloudflareaccess.com", "client-id")).toThrow("https");
    expect(() => cloudflareIssuer("team.cloudflareaccess.com", " ")).toThrow("clientId");
  });

  it("uses OIDC with openid email profile by default", () => {
    expect(provider.scopes).toEqual(["openid", "email", "profile"]);
    expect(provider.usesOidc).toBe(true);
  });

  it("starts with a nonce and the default scopes", async () => {
    const app = new Hono().route(
      "/api/auth/oidc",
      createOidcRoutes({
        providers: defineAuthProviders({ cloudflare: provider }),
        secret: "cloudflare-test-secret",
        transactionCookieName: "cf_tx",
        onSuccess: async () => new Response("ok"),
      }),
    );

    const response = await app.request("http://localhost/api/auth/oidc/cloudflare/start");
    const location = new URL(response.headers.get("location") ?? "");

    expect(location.searchParams.get("scope")).toBe("openid email profile");
    expect(location.searchParams.get("nonce")).toBeTruthy();
  });

  it("maps verified ID token claims", async () => {
    const now = Math.floor(Date.now() / 1000);
    const claims = {
      iss: ISSUER,
      sub: "user-sub",
      aud: "client-id",
      iat: now,
      exp: now + 300,
      email: "user@example.com",
      email_verified: true,
      name: "Ada Lovelace",
      picture: "https://images.example.com/ada.png",
    } as client.IDToken;

    await expect(provider.resolveIdentity(identityInput(configuration, claims))).resolves.toEqual({
      provider: "cloudflare",
      subject: "user-sub",
      email: "user@example.com",
      emailVerified: true,
      name: "Ada Lovelace",
      picture: "https://images.example.com/ada.png",
    });
  });

  it("requires a subject in the ID token claims", async () => {
    const now = Math.floor(Date.now() / 1000);
    const claims = {
      iss: ISSUER,
      aud: "client-id",
      iat: now,
      exp: now + 300,
      email: "user@example.com",
    } as unknown as client.IDToken;

    await expect(provider.resolveIdentity(identityInput(configuration, claims))).rejects.toThrow("subject");
  });

  it("forms an identity when email_verified, name and picture are absent", async () => {
    const now = Math.floor(Date.now() / 1000);
    const claims = {
      iss: ISSUER,
      sub: "user-sub",
      aud: "client-id",
      iat: now,
      exp: now + 300,
      email: "user@example.com",
    } as client.IDToken;

    await expect(provider.resolveIdentity(identityInput(configuration, claims))).resolves.toEqual({
      provider: "cloudflare",
      subject: "user-sub",
      email: "user@example.com",
      emailVerified: false,
      name: undefined,
      picture: undefined,
    });
  });
});
