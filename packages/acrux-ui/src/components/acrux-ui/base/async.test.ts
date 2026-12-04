import { describe, expect, it, vi } from "vitest";
import { createAsyncLoaderRetry } from "./async";

describe("createAsyncLoaderRetry", () => {
  it("fails the current load, then retries only the captured loader once", () => {
    const state = createAsyncLoaderRetry();
    const load = vi.fn();
    const fail = vi.fn();

    state.onError(new Error("chunk failed"), load, fail);
    expect(fail).toHaveBeenCalledOnce();

    state.retry();
    state.retry();

    expect(load).toHaveBeenCalledOnce();
  });

  it("rearms after a later loader failure", () => {
    const state = createAsyncLoaderRetry();
    const firstLoad = vi.fn();
    const secondLoad = vi.fn();

    state.onError(new Error("first"), firstLoad, vi.fn());
    state.retry();
    state.onError(new Error("second"), secondLoad, vi.fn());
    state.retry();

    expect(firstLoad).toHaveBeenCalledOnce();
    expect(secondLoad).toHaveBeenCalledOnce();
  });
});
