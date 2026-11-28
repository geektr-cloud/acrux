import type { Context } from "hono";

/**
 * 解析反向代理后的公开 origin。非法值在启动时抛错，与 userpass 的既有行为一致。
 */
export const parsePublicOrigin = (value?: string): string | undefined => (value ? new URL(value).origin : undefined);

/**
 * 带 Origin 时要求与公开 origin（未配置则当前请求 origin）严格同源。
 * 没有 Origin 的请求放行，便于 curl 等非浏览器客户端。
 */
export const hasSameOrigin = (c: Context, publicOrigin?: string): boolean => {
  const origin = c.req.header("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === (publicOrigin ?? new URL(c.req.url).origin);
  } catch {
    return false;
  }
};

/** 允许带 charset 的 `application/json`，其他 Content-Type 一律拒绝。 */
export const hasJsonContentType = (c: Context): boolean => {
  const contentType = c.req.header("content-type");
  if (!contentType) return false;
  return contentType.split(";")[0]?.trim().toLowerCase() === "application/json";
};
