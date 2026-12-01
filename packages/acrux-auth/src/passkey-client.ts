import "webauthn-polyfills";
import type { PasskeyRegistrationMetadata } from "./passkey-metadata";

const DEFAULT_BASE_PATH = "/api/auth/passkey";

export interface PasskeyClientOptions {
  /** 默认 `/api/auth/passkey`；只允许同源路径。 */
  basePath?: string;
}

export interface PasskeyStatus {
  enabled: boolean;
}

/** 注册成功后的 env 配置值与公开元数据；`public_key` 是 COSE 公钥的未填充 base64url。 */
export interface PasskeyRegistrationResult {
  id: string;
  public_key: string;
  /** 旧服务端可能不返回；当前服务端注册成功时提供。 */
  metadata?: PasskeyRegistrationMetadata;
}

export interface PasskeyAuthenticationResult {
  authenticated: boolean;
}

export class PasskeyRequestError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Passkey request failed with status ${status}`);
    this.name = "PasskeyRequestError";
    this.status = status;
  }
}

interface PasskeyCredentialJSON {
  id: string;
  [key: string]: unknown;
}

interface SignalCapablePublicKeyCredential {
  signalUnknownCredential?: (options: { rpId: string; credentialId: string }) => Promise<void>;
}

const resolveBasePath = (options: PasskeyClientOptions): string =>
  (options.basePath ?? DEFAULT_BASE_PATH).replace(/\/+$/, "");

const credentialConstructor = (): typeof PublicKeyCredential | undefined =>
  (globalThis as unknown as { PublicKeyCredential?: typeof PublicKeyCredential }).PublicKeyCredential;

const signalCapableConstructor = (): SignalCapablePublicKeyCredential | undefined =>
  (globalThis as unknown as { PublicKeyCredential?: SignalCapablePublicKeyCredential }).PublicKeyCredential;

const fetchJson = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(url, { credentials: "same-origin", ...init });
  if (!response.ok) throw new PasskeyRequestError(response.status);
  try {
    return (await response.json()) as T;
  } catch {
    throw new PasskeyRequestError(response.status);
  }
};

const post = (url: string, body?: unknown): Promise<Response> =>
  fetch(url, {
    method: "POST",
    credentials: "same-origin",
    ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  });

const requireCredentialConstructor = (): typeof PublicKeyCredential => {
  const constructor = credentialConstructor();
  if (
    !constructor ||
    typeof constructor.parseCreationOptionsFromJSON !== "function" ||
    typeof constructor.parseRequestOptionsFromJSON !== "function"
  ) {
    throw new Error("Passkeys are not supported in this browser");
  }
  return constructor;
};

const signalUnknownCredential = async (rpId: string | undefined, credentialId: string): Promise<void> => {
  const constructor = signalCapableConstructor();
  if (!rpId || !constructor?.signalUnknownCredential) return;
  try {
    await constructor.signalUnknownCredential({ rpId, credentialId });
  } catch {
    // 渐进增强；Signal API 失败不改变登录结果。
  }
};

/**
 * 检测当前环境是否具备原生 WebAuthn 与 JSON 序列化能力。
 * `webauthn-polyfills` 已作为模块副作用导入，覆盖旧浏览器的 parse / toJSON。
 *
 * 不读取 `getClientCapabilities` 的能力位：即使没有平台认证器，
 * USB / NFC 安全密钥仍可完成流程，不能用能力位隐藏入口。
 */
export const supportsPasskeys = async (): Promise<boolean> => {
  if (typeof window === "undefined" || !window.isSecureContext) return false;
  if (typeof navigator === "undefined" || !navigator.credentials) return false;

  const constructor = credentialConstructor();
  return Boolean(
    constructor &&
    typeof constructor.parseCreationOptionsFromJSON === "function" &&
    typeof constructor.parseRequestOptionsFromJSON === "function",
  );
};

export const getPasskeyStatus = (options: PasskeyClientOptions = {}): Promise<PasskeyStatus> =>
  fetchJson<PasskeyStatus>(`${resolveBasePath(options)}/status`);

/** 注册必须已登录；成功后直接返回可写入 env 的 `{ id, public_key }`。 */
export const registerPasskey = async (options: PasskeyClientOptions = {}): Promise<PasskeyRegistrationResult> => {
  const constructor = requireCredentialConstructor();
  const basePath = resolveBasePath(options);

  const optionsResponse = await post(`${basePath}/register/options`);
  if (!optionsResponse.ok) throw new PasskeyRequestError(optionsResponse.status);
  const creationOptionsJSON = (await optionsResponse.json()) as PublicKeyCredentialCreationOptionsJSON;
  const publicKey = constructor.parseCreationOptionsFromJSON(creationOptionsJSON);

  const credential = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential | null;
  if (!credential) throw new Error("Passkey registration was cancelled");

  const encoded = credential.toJSON() as unknown as PasskeyCredentialJSON;
  return fetchJson<PasskeyRegistrationResult>(`${basePath}/register/verify`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(encoded),
  });
};

/** 登录成功只代表服务端已写 session；是否设置 app 登录态由调用方决定。 */
export const authenticatePasskey = async (options: PasskeyClientOptions = {}): Promise<PasskeyAuthenticationResult> => {
  const constructor = requireCredentialConstructor();
  const basePath = resolveBasePath(options);

  const optionsResponse = await post(`${basePath}/login/options`);
  if (!optionsResponse.ok) throw new PasskeyRequestError(optionsResponse.status);
  const requestOptionsJSON = (await optionsResponse.json()) as PublicKeyCredentialRequestOptionsJSON;
  const publicKey = constructor.parseRequestOptionsFromJSON(requestOptionsJSON);

  const credential = (await navigator.credentials.get({ publicKey })) as PublicKeyCredential | null;
  if (!credential) throw new Error("Passkey authentication was cancelled");

  const encoded = credential.toJSON() as unknown as PasskeyCredentialJSON;
  const response = await post(`${basePath}/login/verify`, encoded);
  if (!response.ok) {
    // 只有服务端明确返回未知凭据 404 时才同步密码管理器；注册流程不标记。
    if (response.status === 404) await signalUnknownCredential(publicKey.rpId, encoded.id);
    throw new PasskeyRequestError(response.status);
  }

  return (await response.json()) as PasskeyAuthenticationResult;
};
