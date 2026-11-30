/** 公钥解析 / 验签失败的稳定错误码，便于路由层区分处理。 */
export type PubKeyErrorCode =
  | "invalid-source"
  | "invalid-input"
  | "fetch-failed"
  | "http-error"
  | "timeout"
  | "too-large"
  | "parse-failed"
  | "no-key"
  | "fingerprint-mismatch";

export interface PubKeyErrorOptions {
  cause?: unknown;
  status?: number;
}

/**
 * 公钥服务统一错误。验签的“签名不对”不走这里，而是返回 false；
 * 这里只表示来源、网络、解析或调用参数本身有问题。
 */
export class PubKeyError extends Error {
  readonly code: PubKeyErrorCode;
  readonly status: number | undefined;

  constructor(code: PubKeyErrorCode, message: string, options: PubKeyErrorOptions = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "PubKeyError";
    this.code = code;
    this.status = options.status;
  }
}
