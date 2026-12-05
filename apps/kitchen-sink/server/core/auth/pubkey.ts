import { env } from "cloudflare:workers";
import { Hono } from "hono";
import { createPubKeyPasskeyRoutes, createPubKeyResolver, type PubKeyResolver } from "@geektr.cloud/acrux-auth/server";
import { passkeyStore } from "./passkey";

// wrangler types 把空字符串占位推成字面量类型；显式收宽，生产值由 vars 覆盖。
const initialPublicKey: string = env.INITIAL_PUBLIC_KEY;

/**
 * PGP 信任起点：未配置时不创建 resolver。
 * 禁用 autoStart：Workers 不允许 module global 异步 I/O，必须由首个请求上下文调用
 * `ensureStarted()` 启动；缓存与 singleflight 仍由 resolver 内部维护。
 */
export const pubkeyResolver: PubKeyResolver | undefined = initialPublicKey
  ? createPubKeyResolver(initialPublicKey, { autoStart: false })
  : undefined;

/**
 * 是否已在请求上下文里触发首次解析。只是内存标记，不发起 I/O。
 * 用 waitUntil 绑定首个请求的生命周期，避免响应结束后 runtime 取消后台 fetch。
 */
let pubkeyStartRequested = false;

/**
 * PGP 授权 Passkey 注册路由：`GET /keys`、`POST /refresh`、`POST /register`。
 *
 * 匿名可用；refresh 不鉴权，Origin / JSON 校验由包内负责。注册通过的凭据加入
 * 与静态 `PASSKEY_*` 共享的 per-isolate store，立即对登录端点生效。
 *
 * 未配置信任起点时返回 JSON 404：SPA 兜底会把未匹配的 GET 变成 HTML 200，
 * 前端需要可解析的状态来区分“未配置”和“加载失败”。
 */
export const pubkeyRoutes = new Hono()
  .use("/*", async (c, next) => {
    // 每个请求都经过；只有第一次真正启动解析，之后为幂等空操作。
    // 不能在 module global 发 fetch：Workers 禁止 global scope 异步 I/O。
    if (pubkeyResolver && !pubkeyStartRequested) {
      pubkeyStartRequested = true;
      pubkeyResolver.ensureStarted();
      // ensureStarted 不暴露内部 Promise；refresh 与它共享同一个 singleflight in-flight。
      // 用 waitUntil 挂到当前请求上，否则响应返回后 fetch 可能被取消。
      c.executionCtx.waitUntil(pubkeyResolver.refresh().catch(() => undefined));
    }
    await next();
  })
  .route(
    "/",
    pubkeyResolver
      ? createPubKeyPasskeyRoutes({
          resolver: pubkeyResolver,
          store: passkeyStore,
          publicOrigin: env.PUBLIC_ORIGIN || undefined,
        })
      : new Hono().all("/*", (c) => c.json({ status: "disabled", error: "Not Configured" }, 404)),
  );
