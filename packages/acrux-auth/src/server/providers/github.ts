import * as client from "openid-client";
import type { AuthProviderDefinition, ProviderOptions } from "../provider";
import { fetchJson, readBoolean, readString } from "../provider";

const GITHUB_ISSUER = "https://github.com";
const GITHUB_AUTHORIZATION_ENDPOINT = "https://github.com/login/oauth/authorize";
const GITHUB_TOKEN_ENDPOINT = "https://github.com/login/oauth/access_token";
const GITHUB_USER_ENDPOINT = "https://api.github.com/user";
const GITHUB_EMAILS_ENDPOINT = "https://api.github.com/user/emails";

const serverMetadata = {
  issuer: GITHUB_ISSUER,
  authorization_endpoint: GITHUB_AUTHORIZATION_ENDPOINT,
  token_endpoint: GITHUB_TOKEN_ENDPOINT,
  response_types_supported: ["code"],
  code_challenge_methods_supported: ["S256"],
} satisfies client.ServerMetadata;

interface GithubUser {
  id?: number;
  login?: string;
  name?: string | null;
  email?: string | null;
  avatar_url?: string | null;
}

export interface GithubEmail {
  email?: string;
  primary?: boolean;
  verified?: boolean;
}

export interface GithubEmailSelection {
  email?: string;
  verified: boolean;
}

const readEmail = (value: unknown): string | undefined => readString(value)?.trim() || undefined;

/**
 * 只有 verified 记录自身带非空 email 时才提升为 verified。
 * public profile email 永远不能借 verified 记录的空 email 变成已验证。
 */
export const selectGithubEmail = (emails: readonly GithubEmail[], publicEmail?: string): GithubEmailSelection => {
  const verifiedRecords = emails.filter((entry) => readBoolean(entry.verified) && Boolean(readEmail(entry.email)));
  const selected = verifiedRecords.find((entry) => readBoolean(entry.primary)) ?? verifiedRecords[0];
  const email = readEmail(selected?.email);
  return email ? { email, verified: true } : { email: readEmail(publicEmail), verified: false };
};

export interface GithubOptions extends ProviderOptions {
  clientSecret: string;
}

/**
 * GitHub OAuth App（不是 OIDC）。没有 id_token，identity 由 `/user` 与
 * `/user/emails`（primary + verified）规范化得到。
 */
export const github = (options: GithubOptions): AuthProviderDefinition => {
  const id = options.id ?? "github";
  const label = options.label ?? "GitHub";
  const scopes = options.scopes ?? ["read:user", "user:email"];

  const injected = options.configuration;
  const getConfiguration = injected
    ? () => Promise.resolve(injected)
    : () => Promise.resolve(new client.Configuration(serverMetadata, options.clientId, options.clientSecret));

  return {
    id,
    label,
    usesOidc: false,
    scopes,
    redirectUri: options.redirectUri,
    getConfiguration,
    async resolveIdentity({ accessToken }) {
      const headers = {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "acrux-auth",
      };

      const user = await fetchJson<GithubUser>(GITHUB_USER_ENDPOINT, { headers });
      const subject = typeof user.id === "number" ? String(user.id) : undefined;
      if (!subject) throw new Error("GitHub did not return a user id");

      const publicEmail = readEmail(user.email);
      let email = publicEmail;
      let emailVerified = false;

      if (scopes.includes("user:email")) {
        try {
          const emails = await fetchJson<GithubEmail[]>(GITHUB_EMAILS_ENDPOINT, { headers });
          const selection = selectGithubEmail(emails, publicEmail);
          email = selection.email;
          emailVerified = selection.verified;
        } catch {
          // 用户可能拒绝 email scope；保留公开 profile 中的 email（视为未验证）。
        }
      }

      return {
        provider: id,
        subject,
        email,
        emailVerified,
        name: readString(user.name) ?? readString(user.login),
        picture: readString(user.avatar_url),
      };
    },
  };
};
