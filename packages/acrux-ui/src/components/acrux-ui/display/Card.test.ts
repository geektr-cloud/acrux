import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import Card from "./Card.vue";

describe("Card", () => {
  it("uses article semantics and connects its visible title", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            Card,
            { title: "配置", description: "本地生成", "data-probe": "consumer" },
            {
              default: () => "内容",
              actions: () => h("button", { type: "button" }, "操作"),
            },
          ),
      }),
    );

    expect(html).toContain("<article");
    expect(html).toContain('data-probe="consumer"');
    expect(html).toContain("aria-labelledby=");
    expect(html).toContain("配置");
    expect(html).toContain("本地生成");
    expect(html).toContain('data-slot="card-action"');
    expect(html).toContain("内容");
  });
});
