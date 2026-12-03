import type { ClientResponse } from "hono/client";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HonoApiError, setResponseInterceptor, useResponse } from "./hono";

type TestRpcResponse<T> = Promise<ClientResponse<T, ContentfulStatusCode, "json">>;

// Response implements the runtime surface used by useResponse; this adapter is test-only.
const rpcResponse = <T>(response: Response): TestRpcResponse<T> =>
  Promise.resolve(response) as unknown as TestRpcResponse<T>;

afterEach(() => {
  setResponseInterceptor(undefined);
  vi.restoreAllMocks();
});

describe("useResponse", () => {
  it("parses successful JSON and applies the transform", async () => {
    const response = Response.json({ name: "node", count: 2 });

    await expect(
      useResponse(rpcResponse<{ name: string; count: number }>(response), (dto) => `${dto.name}:${dto.count * 2}`),
    ).resolves.toBe("node:4");
  });

  it("throws HonoApiError with the response status and error message", async () => {
    const response = Response.json({ error: "invalid config" }, { status: 422 });

    const caught: unknown = await useResponse(rpcResponse(response)).catch((error: unknown) => error);

    expect(caught).toBeInstanceOf(HonoApiError);
    expect(caught).toMatchObject({ status: 422, message: "invalid config" });
  });

  it("lets a 401 interceptor abort without parsing the response body", async () => {
    const response = Response.json({ error: "must not be read" }, { status: 401 });
    const json = vi.spyOn(response, "json");
    const interceptor = vi.fn(() => true);
    setResponseInterceptor(interceptor);

    const caught: unknown = await useResponse(rpcResponse(response)).catch((error: unknown) => error);

    expect(caught).toBeInstanceOf(HonoApiError);
    expect(caught).toMatchObject({ status: 401, message: "HTTP 401" });
    expect(interceptor).toHaveBeenCalledWith({ ok: false, status: 401 });
    expect(json).not.toHaveBeenCalled();
  });

  it("can reset the interceptor so later requests use normal response handling", async () => {
    setResponseInterceptor(() => true);
    setResponseInterceptor(undefined);

    await expect(useResponse(rpcResponse(Response.json({ ok: true })))).resolves.toEqual({ ok: true });
  });
});
