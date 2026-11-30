import type { PubKeyResolverStatus, ResolvedPubKey } from "../../pubkey-types";
import { normalizeFullFingerprint } from "./keys";
import { resolvePubKey, type ResolvePubKeyOptions } from "./resolve";

export type { PubKeyResolverStatus } from "../../pubkey-types";

export interface PubKeyResolverOptions extends ResolvePubKeyOptions {
  /** 构造时是否立即启动解析；默认 true。Workers 禁止 module global fetch 时可设 false。 */
  autoStart?: boolean;
}

export interface PubKeyResolver {
  /** 当前解析状态；构造后默认进入 loading。 */
  readonly status: PubKeyResolverStatus;
  /** 最近一次失败；成功后清空。 */
  readonly error: Error | undefined;
  /** 当前成功缓存的 key 快照；失败不会清掉旧值。 */
  list(): ResolvedPubKey[];
  /** 按 primary fingerprint 精确查找；找不到返回 undefined。 */
  get(fingerprint: string): ResolvedPubKey | undefined;
  /**
   * 首次调用触发一次后台解析并记录已启动；之后不再主动重复。
   * 与手动 refresh 共享在途 Promise，失败后需要手动 refresh 才会重试。
   */
  ensureStarted(): void;
  /** 手动重新解析；在途调用共享同一个 Promise（singleflight）。 */
  refresh(): Promise<ResolvedPubKey[]>;
}

const copyKey = (key: ResolvedPubKey): ResolvedPubKey => ({
  ...key,
  suggested_usernames: [...key.suggested_usernames],
});

/**
 * per-isolate 公钥缓存控制器。autoStart（默认 true）时构造即发起一次解析；
 * autoStart:false 时绝不在构造期 fetch，由首次 ensureStarted 启动。启动失败
 * 被吞掉但状态可读；成功后缓存到实例销毁；refresh 成功时原子替换，失败时
 * 保留旧成功缓存。所有状态都在闭包内，不存在跨实例共享。
 */
export const createPubKeyResolver = (source: string, options: PubKeyResolverOptions = {}): PubKeyResolver => {
  const { autoStart = true, ...resolveOptions } = options;
  let status: PubKeyResolverStatus = "loading";
  let lastError: Error | undefined;
  let keys: readonly ResolvedPubKey[] = [];
  let inFlight: Promise<ResolvedPubKey[]> | undefined;
  let started = false;

  const run = async (): Promise<ResolvedPubKey[]> => {
    status = "loading";
    lastError = undefined;

    try {
      const resolved = await resolvePubKey(source, resolveOptions);
      keys = resolved;
      status = "ready";
      return keys.map(copyKey);
    } catch (cause) {
      lastError = cause instanceof Error ? cause : new Error(String(cause));
      status = "error";
      throw lastError;
    }
  };

  const refresh = (): Promise<ResolvedPubKey[]> => {
    if (inFlight) return inFlight;

    const pending = run();
    inFlight = pending;
    void pending
      .finally(() => {
        if (inFlight === pending) inFlight = undefined;
      })
      .catch(() => {
        // 初始调用没有 await；这里确保失败不会变成 unhandled rejection。
      });
    return pending;
  };

  const ensureStarted = (): void => {
    if (started) return;
    started = true;
    void refresh().catch(() => {
      // 启动尝试失败只记录在 status / error 中；之后由手动 refresh 重试。
    });
  };

  if (autoStart) ensureStarted();

  return {
    get status() {
      return status;
    },
    get error() {
      return lastError;
    },
    list: () => keys.map(copyKey),
    get: (fingerprint) => {
      let normalized: string;
      try {
        normalized = normalizeFullFingerprint(fingerprint);
      } catch {
        return undefined;
      }
      const found = keys.find((key) => key.fingerprint === normalized);
      return found ? copyKey(found) : undefined;
    },
    ensureStarted,
    refresh,
  };
};
