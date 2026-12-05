import { createMiddleware } from "hono/factory";
import { HttpErr } from "@geektr.cloud/acrux-server";
import { authSession } from "@server/core/auth/session";

/**
 * 匿名只读：GET / HEAD 不需要 session；写操作必须有效 session。
 * `/api/auth/*` 是登录流程本身，保持公开。
 */
export const requireAuth = createMiddleware(async (c, next) => {
  if (c.req.path.startsWith("/api/auth/")) return next();

  const identity = await authSession.get(c);
  if (identity) {
    c.set("authIdentity", identity);
    return next();
  }

  if (c.req.method === "GET" || c.req.method === "HEAD") return next();

  throw HttpErr(401, "unauthorized");
});
