import { Hono, type Context, type MiddlewareHandler } from "hono";
import { z } from "zod";
import type { AuthSession } from "./session";

const loginBody = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const hasJsonContentType = (c: Context): boolean => {
  const contentType = c.req.header("content-type");
  if (!contentType) return false;
  return contentType.split(";")[0]?.trim().toLowerCase() === "application/json";
};

const hasSameOrigin = (c: Context, publicOrigin?: string): boolean => {
  const origin = c.req.header("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === (publicOrigin ?? new URL(c.req.url).origin);
  } catch {
    return false;
  }
};

const digest = async (value: string): Promise<Uint8Array> =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));

/** 先哈希再逐字节比较，避免直接比较凭据时的明显时序差异。 */
const constantTimeEqual = async (left: string, right: string): Promise<boolean> => {
  const [a, b] = await Promise.all([digest(left), digest(right)]);
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) {
    difference |= (a[index] ?? 0) ^ (b[index] ?? 0);
  }
  return difference === 0;
};

export interface UserPassOptions {
  username: string;
  password: string;
  session: AuthSession;
  /** 可选：把 username 映射为自定义 opaque session identity；默认直接用 username。 */
  sessionIdentity?: (username: string) => string;
  /**
   * 反向代理后的公开 origin，例如 `https://acrux.example.com`。
   * 配置后 Origin 校验与它比较，未配置才回退当前请求 origin。
   */
  publicOrigin?: string;
}

/**
 * userpass 路由：`POST /login`、`POST /logout`、`GET /me`。
 * 凭据错误统一 401，不区分用户名或密码错误。
 */
export const createUserPassRoutes = (options: UserPassOptions) => {
  const { username, password, session } = options;
  const identityOf = options.sessionIdentity ?? ((name: string) => name);
  const publicOrigin = options.publicOrigin ? new URL(options.publicOrigin).origin : undefined;

  return new Hono()
    .post("/login", async (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return c.json({ error: "Forbidden" }, 403);
      if (!hasJsonContentType(c)) {
        return c.json({ error: "Unsupported Media Type" }, 415);
      }

      const body: unknown = await c.req.json().catch(() => undefined);
      const parsed = loginBody.safeParse(body);
      if (!parsed.success) return c.json({ authenticated: false, error: "Unauthorized" }, 401);

      const [validUsername, validPassword] = await Promise.all([
        constantTimeEqual(username, parsed.data.username),
        constantTimeEqual(password, parsed.data.password),
      ]);
      if (!validUsername || !validPassword) {
        return c.json({ authenticated: false, error: "Unauthorized" }, 401);
      }

      await session.set(c, identityOf(username));
      return c.json({ authenticated: true, username });
    })
    .post("/logout", (c) => {
      if (!hasSameOrigin(c, publicOrigin)) return c.json({ error: "Forbidden" }, 403);
      session.clear(c);
      return c.json({ authenticated: false });
    })
    .get("/me", async (c) => {
      const identity = await session.get(c);
      return c.json(identity ? { authenticated: true, username: identity } : { authenticated: false });
    });
};

export interface RequireAuthOptions {
  /** 未登录时放行 GET / HEAD，便于未登录只读页面。默认 false。 */
  allowRead?: boolean;
}

/**
 * 可选鉴权中间件。通过后可从 `c.get("authIdentity")` 取到 opaque identity。
 * `session.get` 仍然公开，应用可以自己实现更细的权限逻辑。
 */
export const createRequireAuth = (session: AuthSession, options: RequireAuthOptions = {}): MiddlewareHandler => {
  return async (c, next) => {
    const identity = await session.get(c);
    if (identity) {
      c.set("authIdentity", identity);
      await next();
      return;
    }

    if (options.allowRead && (c.req.method === "GET" || c.req.method === "HEAD")) {
      await next();
      return;
    }

    return c.json({ error: "Unauthorized" }, 401);
  };
};
