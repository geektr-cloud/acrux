import type { Component } from "vue";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import QrBtn from "./QrBtn.vue";
import { captureModalOpenError, failModalLoad } from "./qr";

const modalState = vi.hoisted(() => ({
  component: undefined as Component | undefined,
  open: vi.fn(async () => "opened"),
  close: vi.fn(async () => "closed"),
  destroy: vi.fn(),
}));

vi.mock("vue-final-modal", () => ({
  useModal: (options: { component: Component }) => {
    modalState.component = options.component;
    return { open: modalState.open, close: modalState.close, destroy: modalState.destroy };
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  modalState.component = undefined;
});

describe("QrBtn modal failures", () => {
  it("captures open rejection without an unhandled promise and allows a later open", async () => {
    const error = new Error("模态服务不可用");
    const open = vi.fn().mockRejectedValueOnce(error).mockResolvedValueOnce("opened");
    const onError = vi.fn();

    await captureModalOpenError(open, onError);
    expect(onError).toHaveBeenCalledWith(error);

    await captureModalOpenError(open, onError);
    expect(open).toHaveBeenCalledTimes(2);
    expect(onError).toHaveBeenCalledOnce();
  });

  it("keeps the trigger accessible beside the local error region", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => h(QrBtn, { value: "https://example.com", label: "查看二维码", "data-test": "qr-trigger" }),
      }),
    );

    expect(html).toContain('data-slot="qr-btn"');
    expect(html).toContain('aria-label="查看二维码"');
    expect(html).toMatch(/<button[^>]*data-test="qr-trigger"/);
    expect(html).not.toContain('role="alert"');
    expect(modalState.component).toBeDefined();
  });

  it("settles a failed lazy modal so a later click can reload it", () => {
    const error = new Error("二维码分块加载失败");
    const fail = vi.fn();
    const destroy = vi.fn();
    const onError = vi.fn();

    failModalLoad(error, fail, destroy, onError);

    expect(onError).toHaveBeenCalledWith(error);
    expect(fail).toHaveBeenCalledOnce();
    expect(destroy).toHaveBeenCalledOnce();
  });
});
