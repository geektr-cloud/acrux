import { cose, isoBase64URL, isoCBOR } from "@simplewebauthn/server/helpers";
import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";
import {
  PASSKEY_CHALLENGE_MAX_AGE_MS,
  PASSKEY_CHALLENGE_PREFIX,
  parsePasskeyChallenge,
  serializePasskeyChallenge,
  type PasskeyChallenge,
} from "./passkey/challenge";
import { createPasskeyRoutes, type PasskeyVerifier, type PasskeyRoutesOptions } from "./passkey";
import { createAuthSession } from "./session";
import { createUserPassRoutes } from "./userpass";

const SECRET = "acrux-auth-passkey-secret-0123456789";
const SESSION_COOKIE = "acrux_session";
const PASSKEY_COOKIE = "acrux_passkey";
const CREDENTIAL_ID = "ZXhpc3RpbmctY3JlZGVudGlhbA";
/** 有效 COSE EC2 P-256 公钥（x/y 各 32 字节），作为 env 配置 fixture。 */
const CREDENTIAL_PUBLIC_KEY =
  "pQECAyYgASFYIAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBIlggAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgI";
const CREDENTIAL_PUBLIC_KEY_BYTES = isoBase64URL.toBuffer(CREDENTIAL_PUBLIC_KEY);

interface TestVerifier {
  verifier: PasskeyVerifier;
  verifyRegistration: ReturnType<typeof vi.fn>;
  verifyAuthentication: ReturnType<typeof vi.fn>;
}

const createVerifier = (): TestVerifier => {
  const verifyRegistration = vi.fn();
  const verifyAuthentication = vi.fn();
  return {
    verifier: { verifyRegistration, verifyAuthentication } as unknown as PasskeyVerifier,
    verifyRegistration,
    verifyAuthentication,
  };
};

const createApp = (
  options: Partial<PasskeyRoutesOptions> = {},
  verifier: PasskeyVerifier = createVerifier().verifier,
) => {
  const session = createAuthSession({ secret: SECRET, cookieName: SESSION_COOKIE });
  const app = new Hono()
    .get("/session/:identity", async (c) => {
      await session.set(c, c.req.param("identity"));
      return c.json({ ok: true });
    })
    .route("/auth", createUserPassRoutes({ username: "admin", password: "password", session }))
    .route(
      "/passkey",
      createPasskeyRoutes({
        rpName: "Acrux",
        username: "admin",
        session,
        secret: SECRET,
        challengeCookieName: PASSKEY_COOKIE,
        verifier,
        ...options,
      }),
    );
  return { app, session };
};

const setCookie = (response: Response, name: string): string => {
  const pair = response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0] ?? "")
    .find((candidate) => candidate.startsWith(`${name}=`));
  if (!pair) throw new Error(`expected ${name} cookie`);
  return pair;
};

const cookieHeader = (response: Response, name: string): string => {
  const cookie = setCookie(response, name);
  return cookie.slice(cookie.indexOf("=") + 1);
};

const decodeCookieValue = (response: Response, name: string): string =>
  decodeURIComponent(cookieHeader(response, name));

const sessionCookie = async (app: Hono, identity = "user-1"): Promise<string> => {
  const response = await app.request(`http://localhost/session/${identity}`);
  return setCookie(response, SESSION_COOKIE);
};

const request = async (
  app: Hono,
  path: string,
  options: { cookie?: string; origin?: string; body?: unknown; contentType?: string | null } = {},
): Promise<Response> =>
  app.request(`http://localhost${path}`, {
    method: "POST",
    headers: {
      ...(options.cookie ? { cookie: options.cookie } : {}),
      ...(options.origin ? { origin: options.origin } : {}),
      ...(options.body === undefined || options.contentType === null
        ? {}
        : { "content-type": options.contentType ?? "application/json" }),
    },
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
  });

const registrationBody = (id = "registered-credential") => ({
  id,
  rawId: id,
  type: "public-key",
  response: { clientDataJSON: "client-data", attestationObject: "attestation" },
  clientExtensionResults: {},
});

const authenticationBody = (id = CREDENTIAL_ID) => ({
  id,
  rawId: id,
  type: "public-key",
  response: {
    clientDataJSON: "client-data",
    authenticatorData: "authenticator-data",
    signature: "signature",
  },
  clientExtensionResults: {},
});

const startRegistration = async (app: Hono, cookie: string) => {
  const response = await request(app, "/passkey/register/options", { cookie });
  expect(response.status).toBe(200);
  return { response, challengeCookie: setCookie(response, PASSKEY_COOKIE) };
};

const startAuthentication = async (app: Hono) => {
  const response = await request(app, "/passkey/login/options");
  expect(response.status).toBe(200);
  return { response, challengeCookie: setCookie(response, PASSKEY_COOKIE) };
};

describe("passkey status", () => {
  it("reports disabled without leaking credential configuration", async () => {
    const { app } = createApp();
    const response = await app.request("http://localhost/passkey/status");
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ enabled: false });
    expect(text).not.toContain(CREDENTIAL_ID);
  });

  it("reports enabled without leaking id or public key", async () => {
    const { app } = createApp({
      credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY },
    });
    const response = await app.request("http://localhost/passkey/status");
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ enabled: true });
    expect(text).not.toContain(CREDENTIAL_ID);
    expect(text).not.toContain(CREDENTIAL_PUBLIC_KEY);
  });
});

describe("passkey registration", () => {
  it("requires an existing session for registration options", async () => {
    const { app } = createApp();
    const response = await request(app, "/passkey/register/options");
    expect(response.status).toBe(401);
  });

  it("generates strict registration options bound to localhost", async () => {
    const { app } = createApp({
      credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY },
    });
    const cookie = await sessionCookie(app);
    const { response } = await startRegistration(app, cookie);
    const body = (await response.json()) as {
      challenge: string;
      rp: { id: string; name: string };
      user: { name: string; displayName: string };
      authenticatorSelection: { residentKey: string; userVerification: string };
      excludeCredentials: { id: string }[];
      attestation: string;
    };

    expect(body.rp).toEqual({ id: "localhost", name: "Acrux" });
    expect(body.user.name).toBe("admin");
    expect(body.user.displayName).toBe("admin");
    expect(body.authenticatorSelection.userVerification).toBe("required");
    expect(body.authenticatorSelection.residentKey).toBe("discouraged");
    expect(body.attestation).toBe("none");
    expect(body.excludeCredentials).toEqual([{ id: CREDENTIAL_ID, type: "public-key" }]);
    expect(body.challenge.length).toBeGreaterThan(0);
    expect(decodeCookieValue(response, PASSKEY_COOKIE).startsWith(PASSKEY_CHALLENGE_PREFIX)).toBe(true);
  });

  it("returns the credential id and unpadded base64url public key", async () => {
    const { verifier, verifyRegistration } = createVerifier();
    verifyRegistration.mockResolvedValue({
      verified: true,
      registrationInfo: {
        credential: { id: "registered-credential", publicKey: new Uint8Array([1, 2, 3]), counter: 0 },
      },
    });
    const { app } = createApp({}, verifier);
    const cookie = await sessionCookie(app);
    const { challengeCookie } = await startRegistration(app, cookie);

    const response = await request(app, "/passkey/register/verify", {
      cookie: `${cookie}; ${challengeCookie}`,
      body: registrationBody(),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "registered-credential", public_key: "AQID" });
    expect(verifyRegistration).toHaveBeenCalledWith(
      expect.objectContaining({
        expectedOrigin: "http://localhost",
        expectedRPID: "localhost",
        requireUserPresence: true,
        requireUserVerification: true,
      }),
    );
  });

  it("consumes the registration challenge once", async () => {
    const { verifier, verifyRegistration } = createVerifier();
    verifyRegistration.mockResolvedValue({
      verified: true,
      registrationInfo: {
        credential: { id: "registered-credential", publicKey: new Uint8Array([1]), counter: 0 },
      },
    });
    const { app } = createApp({}, verifier);
    const cookie = await sessionCookie(app);
    const { challengeCookie } = await startRegistration(app, cookie);
    const cookies = `${cookie}; ${challengeCookie}`;

    const first = await request(app, "/passkey/register/verify", {
      cookie: cookies,
      body: registrationBody(),
    });
    // 浏览器按响应删除挑战 cookie；缺失挑战后无法再次校验。
    const second = await request(app, "/passkey/register/verify", {
      cookie,
      body: registrationBody(),
    });

    expect(first.status).toBe(200);
    expect(
      first.headers
        .getSetCookie()
        .some((cookie) => cookie.startsWith(`${PASSKEY_COOKIE}=`) && cookie.includes("Max-Age=0")),
    ).toBe(true);
    expect(second.status).toBe(401);
    expect(verifyRegistration).toHaveBeenCalledTimes(1);
  });

  it("rejects verification when the session identity changed", async () => {
    const { app } = createApp();
    const firstSession = await sessionCookie(app, "user-1");
    const { challengeCookie } = await startRegistration(app, firstSession);
    const secondSession = await sessionCookie(app, "user-2");

    const response = await request(app, "/passkey/register/verify", {
      cookie: `${secondSession}; ${challengeCookie}`,
      body: registrationBody(),
    });

    expect(response.status).toBe(401);
  });

  it("requires application/json for registration verification", async () => {
    const { verifier, verifyRegistration } = createVerifier();
    const { app } = createApp({}, verifier);
    const cookie = await sessionCookie(app);
    const { challengeCookie } = await startRegistration(app, cookie);
    const cookies = `${cookie}; ${challengeCookie}`;

    const missing = await request(app, "/passkey/register/verify", {
      cookie: cookies,
      body: registrationBody(),
      contentType: null,
    });
    const textPlain = await request(app, "/passkey/register/verify", {
      cookie: cookies,
      body: registrationBody(),
      contentType: "text/plain",
    });

    for (const response of [missing, textPlain]) {
      expect(response.status).toBe(415);
      expect(await response.json()).toEqual({ error: "Unsupported Media Type" });
    }
    expect(verifyRegistration).not.toHaveBeenCalled();
  });

  it("rejects an authentication challenge used for registration", async () => {
    const { app } = createApp({
      credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY },
    });
    const cookie = await sessionCookie(app);
    const { challengeCookie } = await startAuthentication(app);

    const response = await request(app, "/passkey/register/verify", {
      cookie: `${cookie}; ${challengeCookie}`,
      body: registrationBody(),
    });

    expect(response.status).toBe(401);
  });
});

describe("passkey authentication", () => {
  it("returns 503 for login endpoints when no credential is configured", async () => {
    const { app } = createApp();
    expect((await request(app, "/passkey/login/options")).status).toBe(503);
    expect((await request(app, "/passkey/login/verify", { body: authenticationBody() })).status).toBe(503);
  });

  it("offers only the configured credential", async () => {
    const { app } = createApp({
      credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY },
    });
    const { response } = await startAuthentication(app);
    const body = (await response.json()) as {
      challenge: string;
      rpId: string;
      allowCredentials: { id: string; type: string }[];
      userVerification: string;
    };

    expect(body.rpId).toBe("localhost");
    expect(body.allowCredentials).toEqual([{ id: CREDENTIAL_ID, type: "public-key" }]);
    expect(body.userVerification).toBe("required");
    expect(decodeCookieValue(response, PASSKEY_COOKIE).startsWith(PASSKEY_CHALLENGE_PREFIX)).toBe(true);
  });

  it("requires application/json for authentication verification", async () => {
    const { verifier, verifyAuthentication } = createVerifier();
    const { app } = createApp({ credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY } }, verifier);
    const { challengeCookie } = await startAuthentication(app);

    const missing = await request(app, "/passkey/login/verify", {
      cookie: challengeCookie,
      body: authenticationBody(),
      contentType: null,
    });
    const textPlain = await request(app, "/passkey/login/verify", {
      cookie: challengeCookie,
      body: authenticationBody(),
      contentType: "text/plain",
    });

    for (const response of [missing, textPlain]) {
      expect(response.status).toBe(415);
      expect(await response.json()).toEqual({ error: "Unsupported Media Type" });
    }
    expect(verifyAuthentication).not.toHaveBeenCalled();
  });

  it("returns 404 without verifying when the response id does not match", async () => {
    const { verifier, verifyAuthentication } = createVerifier();
    const { app } = createApp({ credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY } }, verifier);
    const { challengeCookie } = await startAuthentication(app);

    const response = await request(app, "/passkey/login/verify", {
      cookie: challengeCookie,
      body: authenticationBody("unknown-credential"),
    });

    expect(response.status).toBe(404);
    expect(verifyAuthentication).not.toHaveBeenCalled();
  });

  it("verifies with the configured credential, counter 0, and writes a session", async () => {
    const { verifier, verifyAuthentication } = createVerifier();
    verifyAuthentication.mockResolvedValue({ verified: true, authenticationInfo: {} });
    const { app } = createApp({ credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY } }, verifier);
    const { challengeCookie } = await startAuthentication(app);

    const response = await request(app, "/passkey/login/verify", {
      cookie: challengeCookie,
      body: authenticationBody(),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ authenticated: true });
    expect(verifyAuthentication).toHaveBeenCalledWith(
      expect.objectContaining({
        expectedOrigin: "http://localhost",
        expectedRPID: "localhost",
        credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY_BYTES, counter: 0 },
        requireUserVerification: true,
      }),
    );

    const me = await app.request("http://localhost/auth/me", {
      headers: { cookie: setCookie(response, SESSION_COOKIE) },
    });
    expect(await me.json()).toEqual({ authenticated: true, username: "passkey:admin" });
  });

  it("returns 401 when verification fails", async () => {
    const { verifier, verifyAuthentication } = createVerifier();
    verifyAuthentication.mockResolvedValue({ verified: false, authenticationInfo: {} });
    const { app } = createApp({ credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY } }, verifier);
    const { challengeCookie } = await startAuthentication(app);

    const response = await request(app, "/passkey/login/verify", {
      cookie: challengeCookie,
      body: authenticationBody(),
    });

    expect(response.status).toBe(401);
    expect(response.headers.getSetCookie().some((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`))).toBe(false);
  });

  it("consumes the authentication challenge once", async () => {
    const { verifier, verifyAuthentication } = createVerifier();
    verifyAuthentication.mockResolvedValue({ verified: true, authenticationInfo: {} });
    const { app } = createApp({ credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY } }, verifier);
    const { challengeCookie } = await startAuthentication(app);

    const first = await request(app, "/passkey/login/verify", {
      cookie: challengeCookie,
      body: authenticationBody(),
    });
    const second = await request(app, "/passkey/login/verify", {
      body: authenticationBody(),
    });

    expect(first.status).toBe(200);
    expect(
      first.headers
        .getSetCookie()
        .some((cookie) => cookie.startsWith(`${PASSKEY_COOKIE}=`) && cookie.includes("Max-Age=0")),
    ).toBe(true);
    expect(second.status).toBe(401);
    expect(verifyAuthentication).toHaveBeenCalledTimes(1);
  });
});

describe("passkey origin handling", () => {
  it("rejects cross-origin registration and login", async () => {
    const { app } = createApp({
      credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY },
    });
    const cookie = await sessionCookie(app);

    const registration = await request(app, "/passkey/register/options", {
      cookie,
      origin: "https://evil.example",
    });
    const authentication = await request(app, "/passkey/login/options", {
      origin: "https://evil.example",
    });

    expect(registration.status).toBe(403);
    expect(authentication.status).toBe(403);
  });

  it("allows non-browser clients without an Origin header", async () => {
    const { app } = createApp();
    const cookie = await sessionCookie(app);
    const response = await request(app, "/passkey/register/options", { cookie });
    expect(response.status).toBe(200);
  });

  it("uses the configured public origin for expectedOrigin and rpID", async () => {
    const { app } = createApp({
      publicOrigin: "https://acrux.example.com",
      credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY },
    });
    const cookie = await sessionCookie(app);

    const registration = await request(app, "/passkey/register/options", {
      cookie,
      origin: "https://acrux.example.com",
    });
    const body = (await registration.json()) as { rp: { id: string } };

    expect(registration.status).toBe(200);
    expect(body.rp.id).toBe("acrux.example.com");
  });
});

describe("passkey configuration", () => {
  it("accepts a valid COSE credential", () => {
    expect(() => createApp({ credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY } })).not.toThrow();
  });

  it("rejects non-empty canonical base64url credential ids", () => {
    expect(() => createApp({ credential: { id: "", publicKey: CREDENTIAL_PUBLIC_KEY } })).toThrow();
    expect(() => createApp({ credential: { id: "not base64url", publicKey: CREDENTIAL_PUBLIC_KEY } })).toThrow();
    expect(() => createApp({ credential: { id: "A", publicKey: CREDENTIAL_PUBLIC_KEY } })).toThrow();
    expect(() => createApp({ credential: { id: "AB", publicKey: CREDENTIAL_PUBLIC_KEY } })).toThrow();
    expect(() => createApp({ credential: { id: "cGFkZGluZw==", publicKey: CREDENTIAL_PUBLIC_KEY } })).toThrow();
  });

  it("rejects malformed or non-COSE public keys at startup", () => {
    const incompleteCose = isoBase64URL.fromBuffer(isoCBOR.encode(new Map([[cose.COSEKEYS.kty, cose.COSEKTY.EC2]])));

    expect(() => createApp({ credential: { id: CREDENTIAL_ID, publicKey: `${CREDENTIAL_PUBLIC_KEY}=` } })).toThrow();
    expect(() => createApp({ credential: { id: CREDENTIAL_ID, publicKey: "not base64url" } })).toThrow();
    expect(() => createApp({ credential: { id: CREDENTIAL_ID, publicKey: "AQID" } })).toThrow();
    expect(() => createApp({ credential: { id: CREDENTIAL_ID, publicKey: incompleteCose } })).toThrow();
  });

  it("rejects an invalid publicOrigin at startup", () => {
    expect(() => createApp({ publicOrigin: "not a url" })).toThrow();
  });
});

describe("passkey challenge parsing", () => {
  const challenge: PasskeyChallenge = {
    mode: "registration",
    challenge: "challenge-value",
    iat: 1_000,
    rpID: "localhost",
    origin: "http://localhost",
    identity: "user-1",
  };

  it("requires the pk1 prefix", () => {
    expect(parsePasskeyChallenge(serializePasskeyChallenge(challenge), "registration", 1_000)).toEqual(challenge);
    expect(parsePasskeyChallenge(`tx1.${JSON.stringify(challenge)}`, "registration", 1_000)).toBeUndefined();
    expect(parsePasskeyChallenge(`s1.${JSON.stringify(challenge)}`, "registration", 1_000)).toBeUndefined();
  });

  it("binds the challenge to a mode", () => {
    const raw = serializePasskeyChallenge(challenge);
    expect(parsePasskeyChallenge(raw, "authentication", 1_000)).toBeUndefined();
  });

  it("expires after five minutes and rejects impossible future timestamps", () => {
    const raw = serializePasskeyChallenge(challenge);
    expect(parsePasskeyChallenge(raw, "registration", 1_000 + PASSKEY_CHALLENGE_MAX_AGE_MS)).toBeDefined();
    expect(parsePasskeyChallenge(raw, "registration", 1_000 + PASSKEY_CHALLENGE_MAX_AGE_MS + 1)).toBeUndefined();
    expect(parsePasskeyChallenge(raw, "registration", 1_000 - 61_000)).toBeUndefined();
  });

  it("rejects malformed payloads", () => {
    expect(parsePasskeyChallenge("pk1.not-json", "registration")).toBeUndefined();
    expect(parsePasskeyChallenge("pk1.{}", "registration")).toBeUndefined();
    expect(parsePasskeyChallenge(undefined, "registration")).toBeUndefined();
    expect(parsePasskeyChallenge(false, "registration")).toBeUndefined();
  });
});

describe("passkey cookie isolation", () => {
  it("rejects a session cookie used as a passkey challenge", async () => {
    const { verifier, verifyAuthentication } = createVerifier();
    const { app } = createApp({ credential: { id: CREDENTIAL_ID, publicKey: CREDENTIAL_PUBLIC_KEY } }, verifier);
    const session = await sessionCookie(app);

    const response = await request(app, "/passkey/login/verify", {
      cookie: session,
      body: authenticationBody(),
    });

    expect(response.status).toBe(401);
    expect(verifyAuthentication).not.toHaveBeenCalled();
  });

  it("rejects a passkey challenge used as a session cookie", async () => {
    const { app } = createApp();
    const cookie = await sessionCookie(app);
    const { challengeCookie } = await startRegistration(app, cookie);
    const me = await app.request("http://localhost/auth/me", {
      headers: { cookie: challengeCookie },
    });
    expect(await me.json()).toEqual({ authenticated: false });
  });
});
