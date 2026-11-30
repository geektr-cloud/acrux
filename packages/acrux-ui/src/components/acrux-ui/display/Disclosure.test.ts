import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import Disclosure from "./Disclosure.vue";

const renderDisclosure = (props: Record<string, unknown> = {}) =>
  renderToString(
    createSSRApp({
      render: () => h(Disclosure, { summary: "实现详情", ...props }, { default: () => h("p", "折叠内容") }),
    }),
  );

describe("Disclosure", () => {
  it("uses the Collapsible trigger and defaults to closed", async () => {
    const html = await renderDisclosure();
    expect(html).toContain("<button");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('data-state="closed"');
    expect(html).toContain("实现详情");
    expect(html).toContain("focus-visible:ring-2");
    expect(html).toContain("motion-safe:transition-transform");
    expect(html).not.toContain("<details");
    expect(html).not.toContain("<summary");
  });

  it("supports initial open state and forwards attrs to the root", async () => {
    const html = await renderDisclosure({
      open: true,
      id: "disclosure-root",
      role: "region",
      "aria-label": "详情区域",
      "data-example": "open",
      class: "custom-marker",
    });

    expect(html.startsWith("<div ")).toBe(true);
    expect(html).toContain('id="disclosure-root"');
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="详情区域"');
    expect(html).toContain('data-example="open"');
    expect(html).toContain("custom-marker");
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('data-state="open"');
    expect(html).toContain("-rotate-180");
    expect(html).toContain("折叠内容");
  });
});
