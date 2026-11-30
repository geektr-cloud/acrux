import type {
  PubKeyPasskeyRegisterRequest,
  PubKeyPasskeyRegisterResponse,
  PubKeyResolverStatus,
  ResolvedPubKey,
} from "./pubkey-types";

const DEFAULT_BASE_PATH = "/api/auth/pubkey";

export interface PubKeyPasskeyClientOptions {
  /** Default `/api/auth/pubkey`; use a same-origin path. */
  basePath?: string;
}

/** Array responses remain supported for compatibility and have no resolver status. */
export interface PubKeyPasskeyKeysResult {
  status?: PubKeyResolverStatus;
  keys: ResolvedPubKey[];
}

export class PubKeyPasskeyRequestError extends Error {
  readonly status: number;

  constructor(status: number, options?: ErrorOptions) {
    super(`PubKey passkey request failed with status ${status}`, options);
    this.name = "PubKeyPasskeyRequestError";
    this.status = status;
  }
}

interface JsonResult {
  data: unknown;
  status: number;
}

const resolveBasePath = (options: PubKeyPasskeyClientOptions): string =>
  (options.basePath ?? DEFAULT_BASE_PATH).replace(/\/+$/, "");

/** Network failures intentionally propagate unchanged, without an HTTP status. */
const fetchJson = async (url: string, init?: RequestInit): Promise<JsonResult> => {
  const response = await fetch(url, { credentials: "same-origin", ...init });
  if (!response.ok) throw new PubKeyPasskeyRequestError(response.status);
  try {
    return { data: await response.json(), status: response.status };
  } catch (cause) {
    throw new PubKeyPasskeyRequestError(response.status, { cause });
  }
};

const isResolvedKey = (value: unknown): value is ResolvedPubKey => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.fingerprint === "string" &&
    candidate.fingerprint.length > 0 &&
    typeof candidate.armoredKey === "string" &&
    Array.isArray(candidate.suggested_usernames) &&
    candidate.suggested_usernames.every((name) => typeof name === "string")
  );
};

const isResolverStatus = (value: unknown): value is PubKeyResolverStatus =>
  value === "loading" || value === "ready" || value === "error";

const parseKeysResult = (data: unknown, status: number): PubKeyPasskeyKeysResult => {
  if (Array.isArray(data)) return { keys: data.filter(isResolvedKey) };
  if (!data || typeof data !== "object") throw new PubKeyPasskeyRequestError(status);

  const candidate = data as Record<string, unknown>;
  if (!isResolverStatus(candidate.status) || !Array.isArray(candidate.keys)) {
    throw new PubKeyPasskeyRequestError(status);
  }

  return {
    status: candidate.status,
    keys: candidate.keys.filter(isResolvedKey),
  };
};

const requestKeys = async (url: string, init?: RequestInit): Promise<PubKeyPasskeyKeysResult> => {
  const { data, status } = await fetchJson(url, init);
  return parseKeysResult(data, status);
};

export const getPubKeyPasskeyKeys = (options: PubKeyPasskeyClientOptions = {}): Promise<PubKeyPasskeyKeysResult> =>
  requestKeys(`${resolveBasePath(options)}/keys`, { headers: { accept: "application/json" } });

export const refreshPubKeyPasskeyKeys = (options: PubKeyPasskeyClientOptions = {}): Promise<PubKeyPasskeyKeysResult> =>
  requestKeys(`${resolveBasePath(options)}/refresh`, { method: "POST" });

export const registerPubKeyPasskey = async (
  request: PubKeyPasskeyRegisterRequest,
  options: PubKeyPasskeyClientOptions = {},
): Promise<PubKeyPasskeyRegisterResponse> => {
  const { data, status } = await fetchJson(`${resolveBasePath(options)}/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!data || typeof data !== "object") throw new PubKeyPasskeyRequestError(status);
  const candidate = data as Record<string, unknown>;
  if (candidate.registered !== true || typeof candidate.id !== "string" || candidate.id.length === 0) {
    throw new PubKeyPasskeyRequestError(status);
  }
  return { registered: true, id: candidate.id };
};
