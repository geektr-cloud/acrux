import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import Notice from "./Notice.vue";

describe("Notice", () => {
  it("merges normal action padding and keeps actions wrapping in document flow", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            Notice,
            { tone: "error", title: "操作失败" },
            {
              default: () => "正文",
              actions: () => [h("button", "重试"), h("button", "查看日志")],
            },
          ),
      }),
    );

    expect(html).toContain('role="alert"');
    expect(html).toContain("has-data-[slot=alert-action]:pr-2.5");
    expect(html).not.toContain("has-data-[slot=alert-action]:pr-18");
    expect(html).toContain("static col-start-2");
    expect(html).toContain("flex flex-wrap");
    expect(html).not.toContain("-mr-18");
    expect(html).not.toContain("absolute top-");
  });
});
