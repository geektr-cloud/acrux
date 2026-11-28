import { afterEach, describe, expect, it, vi } from "vitest";
import { supportsPasskeys } from "./passkey-client";

interface FakeCredentialConstructor {
  parseCreationOptionsFromJSON?: () => unknown;
  parseRequestOptionsFromJSON?: () => unknown;
  getClientCapabilities?: () => Promise<Record<string, boolean>>;
}

const parseCapable = (extra: FakeCredentialConstructor = {}): FakeCredentialConstructor => ({
  parseCreationOptionsFromJSON: () => ({}),
  parseRequestOptionsFromJSON: () => ({}),
  ...extra,
});

const stubEnvironment = (
  options: {
    secure?: boolean;
    publicKeyCredential?: FakeCredentialConstructor;
    credentials?: object;
  } = {},
): void => {
  vi.stubGlobal("window", { isSecureContext: options.secure ?? true });
  vi.stubGlobal("navigator", { credentials: options.credentials ?? {} });
  vi.stubGlobal("PublicKeyCredential", "publicKeyCredential" in options ? options.publicKeyCredential : parseCapable());
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("supportsPasskeys", () => {
  it("allows security keys even when capability flags deny a platform authenticator", async () => {
    stubEnvironment({
      publicKeyCredential: parseCapable({
        getClientCapabilities: async () => ({
          passkeyPlatformAuthenticator: false,
          conditionalGet: false,
        }),
      }),
    });

    await expect(supportsPasskeys()).resolves.toBe(true);
  });

  it("requires a secure context", async () => {
    stubEnvironment({ secure: false });
    await expect(supportsPasskeys()).resolves.toBe(false);
  });

  it("requires navigator.credentials and both JSON parse helpers", async () => {
    stubEnvironment();
    vi.stubGlobal("navigator", {});
    await expect(supportsPasskeys()).resolves.toBe(false);

    stubEnvironment({ publicKeyCredential: parseCapable() });
    vi.stubGlobal("navigator", undefined);
    await expect(supportsPasskeys()).resolves.toBe(false);

    stubEnvironment({ publicKeyCredential: { parseCreationOptionsFromJSON: () => ({}) } });
    await expect(supportsPasskeys()).resolves.toBe(false);

    stubEnvironment({ publicKeyCredential: undefined });
    await expect(supportsPasskeys()).resolves.toBe(false);
  });
});
