import { type ClientResponse, hc } from "hono/client";
import type { AppType } from "@server/index";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { setResponseInterceptor } from "@geektr.cloud/acrux-core";

export const client = hc<AppType>("/");
export type AppResponse<T> = Promise<ClientResponse<T, ContentfulStatusCode, "json">>;

// 401 → 只把前端登录态切回只读，不强制导航；页面留在原处，写入口自行消失。
const handleUnauthorized = () => {
  void import("@/stores/auth").then(({ useAuthStore }) => {
    useAuthStore().authenticated = false;
  });
};

export { handleUnauthorized as noteUnauthorized };

// 注入 @geektr.cloud/acrux-core 的 useHonoApi，让所有集合调用共享同一套 401 处理。
setResponseInterceptor(({ status }) => {
  if (status === 401) {
    handleUnauthorized();
    return true;
  }
});
