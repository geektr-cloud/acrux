import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import Link from "./Link.vue";

const renderLink = (props: Record<string, unknown>) =>
  renderToString(
    createSSRApp({
      render: () => h(Link, props),
    }),
  );

describe("Link URL protocols", () => {
  it.each(["http://example.com/path", "https://example.com/path", "HTTPS://example.com/path"])(
    "renders an external link for %s",
    async (href) => {
      const html = await renderLink({ href, label: "示例链接" });

      expect(html).toContain(`<a href="${href}"`);
      expect(html).toContain('target="_blank"');
      expect(html).toContain('rel="noopener noreferrer"');
      expect(html).toContain("示例链接");
      expect(html).toContain("（在新窗口打开）");
      expect(html).toContain('aria-label="复制链接"');
    },
  );

  it.each(["/memos/1", "memos/1", "?memo=1", "#memo", "//example.com/memo"])(
    "preserves relative and network-path URL %s",
    async (href) => {
      const html = await renderLink({ href });

      expect(html).toContain(`<a href="${href}"`);
      expect(html).toContain('target="_blank"');
      expect(html).toContain('rel="noopener noreferrer"');
    },
  );

  it.each([
    "javascript:alert(1)",
    " JaVaScRiPt:alert(1)",
    "java\nscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
    "ftp://example.com/file",
    "mailto:user@example.com",
    "tel:+12025550123",
  ])("renders unsafe or non-web URL %s as text", async (href) => {
    const html = await renderLink({ href, label: "不可点击" });

    expect(html).not.toContain("<a");
    expect(html).not.toContain("href=");
    expect(html).not.toContain("（在新窗口打开）");
    expect(html).toContain("不可点击");
    expect(html).toContain('aria-label="复制链接"');
  });

  it("keeps the badge and copy action around a non-link fallback", async () => {
    const html = await renderLink({ href: "javascript:alert(1)", label: "危险链接", variant: "secondary" });

    expect(html).toContain('data-slot="badge"');
    expect(html).not.toContain("<a");
    expect(html).toContain("危险链接");
    expect(html).toContain('aria-label="复制链接"');
  });
});
