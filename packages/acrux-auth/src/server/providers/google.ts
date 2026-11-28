import * as client from "openid-client";
import type { AuthProviderDefinition, ProviderOptions } from "../provider";
import { discoveredConfiguration, readBoolean, readString } from "../provider";

const GOOGLE_ISSUER = "https://accounts.google.com";

export type GoogleOptions = ProviderOptions;

/**
 * Google OIDC。优先使用已验签 ID token 中的 claims；缺少 email 时
 * 再调用 UserInfo，并把 expected subject 绑定到 ID token 的 `sub`。
 */
export const google = (options: GoogleOptions): AuthProviderDefinition => {
  const id = options.id ?? "google";
  const label = options.label ?? "Google";
  const scopes = options.scopes ?? ["openid", "email", "profile"];

  return {
    id,
    label,
    usesOidc: true,
    scopes,
    redirectUri: options.redirectUri,
    getConfiguration: discoveredConfiguration(GOOGLE_ISSUER, options),
    async resolveIdentity({ config, claims, accessToken }) {
      const subject = readString(claims?.sub);
      if (!subject) throw new Error("Google ID token did not contain a subject");

      let email = readString(claims?.email);
      let emailVerified = readBoolean(claims?.email_verified);
      let name = readString(claims?.name);
      let picture = readString(claims?.picture);

      if (!email && config.serverMetadata().userinfo_endpoint) {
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
