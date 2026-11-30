import { PubKeyError } from "./errors";

export const DEFAULT_TIMEOUT_MS = 5_000;
export const DEFAULT_MAX_BYTES = 1_048_576;

const ACCEPT_HEADER = "application/pgp-keys, application/octet-stream, text/plain;q=0.9, */*;q=0.1";

export interface FetchBytesOptions {
  /** 测试可注入；生产使用全局 fetch。 */
  fetch?: typeof fetch;
  timeoutMs?: number;
  maxBytes?: number;
}

const assertHttps = (url: string): void => {
  if (new URL(url).protocol !== "https:") {
    throw new PubKeyError("fetch-failed", `Refusing to fetch a non-HTTPS URL: ${url}`);
  }
};

const readBody = async (response: Response, maxBytes: number): Promise<Uint8Array> => {
  if (!response.body) return new Uint8Array(0);

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new PubKeyError("too-large", `OpenPGP key response exceeds ${maxBytes} bytes`);
    }
    chunks.push(value);
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
};

/**
 * 带 5s 超时与 1MiB 上限的 HTTPS GET。超时覆盖连接与响应体读取，
 * 先看 Content-Length，再按流累计，避免一次读入无界响应。
 */
export const fetchBytes = async (url: string, options: FetchBytesOptions = {}): Promise<Uint8Array> => {
  assertHttps(url);

  const fetchImpl = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { accept: ACCEPT_HEADER },
    });

    if (!response.ok) {
      throw new PubKeyError("http-error", `HTTP ${response.status} for ${url}`, { status: response.status });
    }

    assertHttps(response.url || url);

    const contentLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      throw new PubKeyError("too-large", `OpenPGP key response exceeds ${maxBytes} bytes`);
    }

    return await readBody(response, maxBytes);
  } catch (cause) {
    if (cause instanceof PubKeyError) throw cause;
    if (controller.signal.aborted) {
      throw new PubKeyError("timeout", `Timed out fetching ${url} after ${timeoutMs}ms`, { cause });
    }
    throw new PubKeyError("fetch-failed", `Failed to fetch ${url}`, { cause });
  } finally {
    clearTimeout(timer);
  }
};
