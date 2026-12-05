import { Hono } from "hono";
import { env } from "cloudflare:workers";

import { memoRoutes } from "@server/core/memos/routes";
import { typeRoutes } from "@server/core/types/routes";
import { attachmentRoutes } from "@server/core/attachments/routes";
import { authRoutes, oidcRoutes } from "@server/core/auth/routes";
import { passkeyRoutes } from "@server/core/auth/passkey";
import { pubkeyRoutes } from "@server/core/auth/pubkey";
import { requireAuth } from "@server/middlewares/auth";
import { ErrorHandler } from "@geektr.cloud/acrux-server";

export const app = new Hono()
  .use("/api/*", requireAuth)
  .route("/api/auth", authRoutes)
  .route("/api/auth/oidc", oidcRoutes)
  .route("/api/auth/passkey", passkeyRoutes)
  .route("/api/auth/pubkey", pubkeyRoutes)
  .route("/api/memos", memoRoutes)
  .route("/api/types", typeRoutes)
  .route("/api/attachments", attachmentRoutes);

export type AppType = typeof app;

app.onError(ErrorHandler);
app.get("/*", () => env.ASSETS.fetch("http://localhost/index.html"));

export default app;
