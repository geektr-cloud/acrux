import * as client from "openid-client";
import type { AuthProviderDefinition, ProviderOptions } from "../provider";
import { discoveredConfiguration, readBoolean, readString } from "../provider";

export interface CustomOidcOptions extends ProviderOptions {
  /** 同一 app 可配置多个 Custom OIDC，因此 id 必填。 */
  id: string;
  issuer: string;
}

/**
 * 通用 OIDC。discovery + ID token 验签 / iss / aud / exp / nonce；
 * 若 provider 提供 UserInfo endpoint，则调用并强制校验 sub 匹配。
 */
export const customOidc = (options: CustomOidcOptions): AuthProviderDefinition => {
  const id = options.id;
  const label = options.label ?? id;
  const scopes = options.scopes ?? ["openid", "profile", "email"];

  return {
    id,
    label,
    usesOidc: true,
    scopes,
    redirectUri: options.redirectUri,
    getConfiguration: discoveredConfiguration(options.issuer, options),
    async resolveIdentity({ config, claims, accessToken }) {
      const subject = readString(claims?.sub);
      if (!subject) throw new Error(`${id} ID token did not contain a subject`);

      let email = readString(claims?.email);
      let emailVerified = readBoolean(claims?.email_verified);
      let name = readString(claims?.name);
      let picture = readString(claims?.picture);

      if (config.serverMetadata().userinfo_endpoint) {
        const info = await client.fetchUserInfo(config, accessToken, subject);
        email = readString(info.email) ?? email;
        emailVerified = readBoolean(info.email_verified) || emailVerified;
        name = readString(info.name) ?? name;
        picture = readString(info.picture) ?? picture;
      }

      return { provider: id, subject, email, emailVerified, name, picture };
    },
  };
};
