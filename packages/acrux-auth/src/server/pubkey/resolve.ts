import type * as openpgp from "openpgp";
import type { ResolvedPubKey } from "../../pubkey-types";
import { PubKeyError } from "./errors";
import { fetchBytes, type FetchBytesOptions } from "./http";
import {
  containsPublicKeyArmor,
  isFullFingerprint,
  keyHasEmail,
  keyMatchesKeyId,
  normalizeKeyId,
  parsePublicKeyBody,
  parsePublicKeyInput,
  resolvedPubKeyFromKey,
} from "./keys";
import { wkdUrls } from "./wkd";

export type ResolvePubKeyOptions = FetchBytesOptions;

interface LoadedKeys {
  keys: openpgp.Key[];
  /** github/gitlab 账号名等额外候选用户名。 */
  usernames: string[];
  /** WKD 只汇总匹配请求 email 的 UID 建议名。 */
  suggestionEmail?: string;
}

type ParsedSource =
  | { type: "inline"; armoredKeys: string }
  | { type: "https"; url: string; usernames: string[] }
  | { type: "wkd"; email: string }
  | { type: "keyserver"; host: "ubuntu" | "openpgp"; id: string };

const unsupportedAccountSuffix = /\.(?:keys|pgp)$/i;

const parseAccountUrl = (host: "github" | "gitlab", value: string, source: string): ParsedSource => {
  const account = value.trim();
  if (!account) throw new PubKeyError("invalid-source", `Missing ${host} account in source: ${source}`);
  if (unsupportedAccountSuffix.test(account)) {
    throw new PubKeyError(
      "invalid-source",
      `${host} source must be a plain account name; .keys and .pgp suffixes are not supported`,
    );
  }

  return {
    type: "https",
    url: `https://${host}.com/${encodeURIComponent(account)}.gpg`,
    usernames: [account],
  };
};

const parseSource = (source: string): ParsedSource => {
  const value = source.trim();
  if (!value) throw new PubKeyError("invalid-source", "Empty OpenPGP key source");

  if (containsPublicKeyArmor(value)) return { type: "inline", armoredKeys: value };

  if (/^https:\/\//i.test(value)) {
    let url: URL;
    try {
      url = new URL(value);
    } catch (cause) {
      throw new PubKeyError("invalid-source", `Invalid HTTPS URL: ${value}`, { cause });
    }
    if (url.username || url.password) {
      throw new PubKeyError("invalid-source", "HTTPS key URLs must not contain credentials");
    }
    return { type: "https", url: url.toString(), usernames: [] };
  }

  if (/^http:\/\//i.test(value)) {
    throw new PubKeyError("invalid-source", "Only HTTPS URLs are supported for OpenPGP keys");
  }

  const schemeMatch = /^([A-Za-z][A-Za-z0-9+.-]*):(.*)$/s.exec(value);
  if (schemeMatch) {
    const scheme = (schemeMatch[1] ?? "").toLowerCase();
    const rest = schemeMatch[2] ?? "";

    if (scheme === "github" || scheme === "gitlab") return parseAccountUrl(scheme, rest, value);
    if (scheme === "ubuntu" || scheme === "openpgp") {
      const id = normalizeKeyId(rest);
      return { type: "keyserver", host: scheme, id };
    }

    throw new PubKeyError("invalid-source", `Unsupported OpenPGP key source scheme: ${scheme}`);
  }

  if (value.includes("@")) return { type: "wkd", email: value };

  throw new PubKeyError(
    "invalid-source",
    "Unsupported OpenPGP key source: use inline armor, github:, gitlab:, ubuntu:, openpgp:, an HTTPS URL, or an email",
  );
};

const keyserverUrl = (host: "ubuntu" | "openpgp", id: string): string =>
  host === "ubuntu"
    ? `https://keyserver.ubuntu.com/pks/lookup?op=get&search=${encodeURIComponent(`0x${id}`)}`
    : isFullFingerprint(id)
      ? `https://keys.openpgp.org/vks/v1/by-fingerprint/${id}`
      : `https://keys.openpgp.org/vks/v1/by-keyid/${id}`;

const loadKeyserver = async (
  host: "ubuntu" | "openpgp",
  id: string,
  options: ResolvePubKeyOptions,
): Promise<LoadedKeys> => {
  const keys = await parsePublicKeyBody(await fetchBytes(keyserverUrl(host, id), options));
  const selected = keys.filter((key) => keyMatchesKeyId(key, id));

  if (selected.length === 0) {
    throw new PubKeyError("fingerprint-mismatch", `Key server response does not contain ${id}`);
  }
  return { keys: selected, usernames: [] };
};

/** advanced 子域不存在（DNS 失败或 404/410）时才按规范回退 direct；超时与 5xx 不回退。 */
const shouldFallbackToDirect = (error: unknown): boolean =>
  error instanceof PubKeyError &&
  (error.code === "fetch-failed" || (error.code === "http-error" && (error.status === 404 || error.status === 410)));

const loadWkd = async (email: string, options: ResolvePubKeyOptions): Promise<LoadedKeys> => {
  const lookup = await wkdUrls(email);

  let body: Uint8Array;
  try {
    body = await fetchBytes(lookup.advancedUrl, options);
  } catch (error) {
    if (!shouldFallbackToDirect(error)) throw error;
    body = await fetchBytes(lookup.directUrl, options);
  }

  const keys = await parsePublicKeyBody(body);
  const matching = keys.filter((key) => keyHasEmail(key, lookup.address));
  if (matching.length === 0) {
    throw new PubKeyError("no-key", `WKD response does not contain a key with UID ${lookup.address}`);
  }
  return { keys: matching, usernames: [], suggestionEmail: lookup.address };
};

const loadSource = async (source: string, options: ResolvePubKeyOptions): Promise<LoadedKeys> => {
  const parsed = parseSource(source);

  switch (parsed.type) {
    case "inline":
      return { keys: await parsePublicKeyInput(parsed.armoredKeys), usernames: [] };
    case "https":
      return {
        keys: await parsePublicKeyBody(await fetchBytes(parsed.url, options)),
        usernames: parsed.usernames,
      };
    case "wkd":
      return loadWkd(parsed.email, options);
    case "keyserver":
      return loadKeyserver(parsed.host, parsed.id, options);
  }
};

/**
 * 解析一个公钥来源，返回每把 key 一条记录。支持内联（可多段）armor、
 * github:/gitlab:/ubuntu:/openpgp:、HTTPS armor 或 binary、以及裸 email 的 WKD。
 * 无 key 时统一抛 `PubKeyError("no-key" | "invalid-source")`，不返回空数组。
 */
export const resolvePubKey = async (source: string, options: ResolvePubKeyOptions = {}): Promise<ResolvedPubKey[]> => {
  const loaded = await loadSource(source, options);
  const resolved = new Map<string, ResolvedPubKey>();

  for (const key of loaded.keys) {
    const item = resolvedPubKeyFromKey(key, loaded.usernames, { email: loaded.suggestionEmail });
    const existing = resolved.get(item.fingerprint);
    if (!existing) {
      resolved.set(item.fingerprint, item);
      continue;
    }

    const seen = new Set(existing.suggested_usernames.map((name) => name.toLowerCase()));
    for (const name of item.suggested_usernames) {
      const canonical = name.toLowerCase();
      if (seen.has(canonical)) continue;
      seen.add(canonical);
      existing.suggested_usernames.push(name);
    }
  }

  const keys = [...resolved.values()];
  if (keys.length === 0) throw new PubKeyError("no-key", "No OpenPGP public key found");
  return keys;
};
