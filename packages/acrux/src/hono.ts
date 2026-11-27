import type { ClientResponse } from "hono/client";
import type { ContentfulStatusCode } from "hono/utils/http-status";

/** 非 2xx 响应抛出的错误，携带 status 便于上层（如 401 重定向）分流。 */
export class HonoApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "HonoApiError";
  }
}

/**
 * 响应拦截器：在 res.ok 判定前介入（如 401 清登录态 + 跳转）。
 * 返回 true 表示已处理（useResponse 会抛错中止），返回 false/undefined 则走默认 res.ok 流程。
 * 由 app 层通过 setResponseInterceptor 注入，core 本身不耦合 router/store。
 */
export type ResponseInterceptor = (res: { ok: boolean; status: number }) => boolean | void;

let interceptor: ResponseInterceptor | undefined;
export const setResponseInterceptor = (fn: ResponseInterceptor | undefined) => {
  interceptor = fn;
};

export const useResponse = async <Dto, Out = Dto>(
  response: Promise<ClientResponse<Dto, ContentfulStatusCode, "json">>,
  transform: (dto: Dto) => Out = (dto: Dto) => dto as unknown as Out,
): Promise<Out> => {
  const r = await response;
  if (interceptor?.({ ok: r.ok, status: r.status })) {
    throw new HonoApiError(r.status, `HTTP ${r.status}`);
  }
  if (!r.ok) {
    const data = (await r.json().catch(() => ({}))) as { error?: string };
    throw new HonoApiError(r.status, data.error ?? `HTTP ${r.status}`);
  }
  return transform((await r.json()) as Dto);
};

type JsonResponse<Dto> = ClientResponse<Dto, ContentfulStatusCode, "json">;

/**
 * 路由的返回类型现在会同时带上成功响应与 @hono/zod-validator 的 400 失败响应。
 * 取非 400 分支作为数据 DTO，避免客户端推断落到 ZodSafeParseError。
 */
type SuccessDto<T> =
  T extends ClientResponse<infer Dto, infer Status, "json"> ? ([Status] extends [400] ? never : Dto) : never;

type AnyApi = (...args: never[]) => Promise<unknown>;
type ResultDto<F extends AnyApi> = SuccessDto<Awaited<ReturnType<F>>>;

export const useHonoApi = <F extends AnyApi, Out = ResultDto<F>>(
  api: F,
  transform: (dto: ResultDto<F>) => Out = (dto: ResultDto<F>) => dto as unknown as Out,
) => {
  return (...args: Parameters<F>) =>
    useResponse<ResultDto<F>, Out>(api(...args) as unknown as Promise<JsonResponse<ResultDto<F>>>, transform);
};
