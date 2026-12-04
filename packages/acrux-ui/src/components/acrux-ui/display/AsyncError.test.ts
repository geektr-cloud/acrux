import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import AsyncError from "./AsyncError.vue";

describe("AsyncError", () => {
  it("renders a visible alert with error details and a retry button", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(AsyncError, {
            error: new Error("网络连接中断"),
            title: "编辑器加载失败",
            retryLabel: "重新加载编辑器",
          }),
      }),
    );

    expect(html).toContain('data-slot="async-error"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("编辑器加载失败");
    expect(html).toContain("网络连接中断");
    expect(html).toContain("重新加载编辑器");
    expect(html).toMatch(/<button[^>]*type="button"/);
  });

  it("keeps the title and retry action when the rejection has no message", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => h(AsyncError, { error: undefined }),
      }),
    );

    expect(html).toContain("加载失败");
    expect(html).toContain("重试");
    expect(html).not.toContain('data-slot="alert-description"');
  });
});
