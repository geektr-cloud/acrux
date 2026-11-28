/**
 * 统一身份。身份键是 `provider + subject`，不要按 email 自动合并账号。
 */
export interface AuthIdentity {
  provider: string;
  subject: string;
  email?: string;
  emailVerified?: boolean;
  name?: string;
  picture?: string;
}

/** 可以安全下发给前端的 provider 信息。 */
export interface AuthProviderPublic {
  id: string;
  label: string;
}

export const publicProvider = (provider: AuthProviderPublic): AuthProviderPublic => ({
  id: provider.id,
  label: provider.label,
});
