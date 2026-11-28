import * as client from "openid-client";
import type { AuthIdentity } from "./identity";

export type OidcTokenResponse = client.TokenEndpointResponse & client.TokenEndpointResponseHelpers;

export interface IdentityInput {
  config: client.Configuration;
  tokens: OidcTokenResponse;
  claims: client.IDToken | undefined;
  accessToken: string;
}

/** 服务端 provider 定义。公开给前端时只取 id / label。 */
export interface AuthProviderDefinition {
  readonly id: string;
  readonly label: string;
  readonly usesOidc: boolean;
  readonly scopes: readonly string[];
  /** 显式 redirect_uri；未设置时由路由按 publicOrigin / mountPath 推导。 */
  readonly redirectUri?: string;
  readonly getConfiguration: () => Promise<client.Configuration>;
  readonly resolveIdentity: (input: IdentityInput) => Promise<AuthIdentity>;
}

/** 所有 provider 构造函数的公共选项。 */
export interface ProviderOptions {
  id?: string;
  label?: string;
  clientId: string;
  clientSecret?: string;
  scopes?: readonly string[];
  redirectUri?: string;
  /**
   * 高级 / 测试注入：直接提供已构造的 Configuration，跳过 discovery。
   * 生产环境通常不需要。
   */
  configuration?: client.Configuration;
}

export const readString = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined;

export const readBoolean = (value: unknown): boolean => value === true;

/** JSON 请求；失败只抛状态码，避免把上游响应体写进错误消息。 */
export const fetchJson = async <T>(url: string, init: RequestInit): Promise<T> => {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`Provider request failed with status ${response.status}`);
  return (await response.json()) as T;
};

/** discovery 每次只在 isolate 内执行一次；失败后允许下次重试。 */
export const memoized = <T>(factory: () => Promise<T>): (() => Promise<T>) => {
  let pending: Promise<T> | undefined;
  return () => {
    if (!pending) {
      pending = factory().catch((error: unknown) => {
        pending = undefined;
        throw error;
      });
    }
    return pending;
  };
};

/**
 * 使用 issuer（不是 discovery document URL）做发现，并惰性 memoize。
 */
export const discoveredConfiguration = (
  issuer: string | URL,
  options: ProviderOptions,
): (() => Promise<client.Configuration>) => {
  const injected = options.configuration;
  if (injected) return () => Promise.resolve(injected);

  const issuerUrl = issuer instanceof URL ? issuer : new URL(issuer);
  return memoized(() => client.discovery(issuerUrl, options.clientId, options.clientSecret));
};

/**
 * 校验代码配置的 key 与 provider.id 一致，避免 URL、事务绑定和 identity.provider 分叉。
 */
export const defineAuthProviders = <T extends Record<string, AuthProviderDefinition>>(providers: T): T => {
  for (const [key, provider] of Object.entries(providers)) {
    if (key !== provider.id) {
      throw new Error(`Auth provider key "${key}" must match provider id "${provider.id}"`);
    }
  }
  return providers;
};
