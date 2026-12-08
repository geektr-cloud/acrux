import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import CopyTag from "./CopyTag.vue";

const renderCopyTag = (props: Record<string, unknown>) =>
  renderToString(
    createSSRApp({
      render: () => h(CopyTag, props),
    }),
  );

describe("CopyTag", () => {
  it("keeps its public raw preset and copy action over the shared value display", async () => {
    const html = await renderCopyTag({ value: "alpha", label: "标签" });

    expect(html).toContain('data-slot="copy-tag"');
    expect(html).toContain("标签");
    expect(html).toContain('aria-label="复制标签"');
    expect(html).toContain('data-slot="v-separator"');
  });

  it("keeps badge variants and the empty state without a copy action", async () => {
    const html = await renderCopyTag({ variant: "secondary" });

    expect(html).toContain('data-slot="badge"');
    expect(html).toContain('data-slot="empty-value"');
    expect(html).not.toContain('data-slot="copy-btn"');
  });
});
