import type { AuthProviderDefinition, ProviderOptions } from "../provider";
import { discoveredConfiguration, readBoolean, readString } from "../provider";

const normalizeTeamDomain = (teamDomain: string): string => {
  const input = teamDomain.trim();
  if (!input) throw new Error("cloudflare: teamDomain is required");

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error("cloudflare: teamDomain must be a valid Cloudflare Access team domain");
  }

  if (url.protocol !== "https:") throw new Error("cloudflare: teamDomain must use https");
  if (url.username || url.password) throw new Error("cloudflare: teamDomain must not contain credentials");
  if (url.port) throw new Error("cloudflare: teamDomain must not contain a port");
  if (url.pathname !== "/" && url.pathname !== "") {
    throw new Error("cloudflare: teamDomain must not contain a path");
  }
  if (url.search) throw new Error("cloudflare: teamDomain must not contain a query");
  if (url.hash) throw new Error("cloudflare: teamDomain must not contain a hash");

  return url.hostname;
};

/**
 * 规范化 Cloudflare Access team domain（`team.cloudflareaccess.com` 或完整 https URL），
 * 并根据 Access SaaS OIDC client 组合精确 issuer。
 */
export const cloudflareIssuer = (teamDomain: string, clientId: string): string => {
  const normalizedClientId = clientId.trim();
  if (!normalizedClientId) throw new Error("cloudflare: clientId is required");

  return `https://${normalizeTeamDomain(teamDomain)}/cdn-cgi/access/sso/oidc/${normalizedClientId}`;
};

export interface CloudflareOptions extends ProviderOptions {
  /** `team.cloudflareaccess.com` 或 `https://team.cloudflareaccess.com`。 */
  teamDomain: string;
}

/**
 * Cloudflare Access for SaaS（OIDC）。不是 dashboard self-managed OAuth，
 * 也不读取 `Cf-Access-Jwt-Assertion`。
 *
 * issuer 精确为 `https://<team>.cloudflareaccess.com/cdn-cgi/access/sso/oidc/<clientId>`，
 * 用 discovery 取 endpoints；identity 只来自验签 ID token claims（sub / email 足够，
 * emailVerified / name / picture 可缺省）。默认 scope `openid email profile`。
 */
export const cloudflare = (options: CloudflareOptions): AuthProviderDefinition => {
  const id = options.id ?? "cloudflare";
  const label = options.label ?? "Cloudflare";
  const scopes = options.scopes ?? ["openid", "email", "profile"];
  const clientId = options.clientId.trim();
  if (!clientId) throw new Error("cloudflare: clientId is required");

  const issuer = cloudflareIssuer(options.teamDomain, clientId);
  const providerOptions = { ...options, clientId };

  return {
    id,
    label,
    usesOidc: true,
    scopes,
    redirectUri: options.redirectUri,
    getConfiguration: discoveredConfiguration(issuer, providerOptions),
    async resolveIdentity({ claims }) {
      const subject = readString(claims?.sub);
      if (!subject) throw new Error("Cloudflare ID token did not contain a subject");

      return {
        provider: id,
        subject,
        email: readString(claims?.email),
        emailVerified: readBoolean(claims?.email_verified),
        name: readString(claims?.name),
        picture: readString(claims?.picture),
      };
    },
  };
};
