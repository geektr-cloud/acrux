import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import CodeBlock from "./CodeBlock.vue";

const renderCodeBlock = (props: Record<string, unknown>) =>
  renderToString(
    createSSRApp({
      render: () => h(CodeBlock, props),
    }),
  );

describe("CodeBlock", () => {
  it("overlays copy-only actions without a separate header row", async () => {
    const html = await renderCodeBlock({ value: "const value = 1;" });

    expect(html).toContain('data-slot="copy-btn"');
    expect(html).toContain("absolute");
    expect(html).toContain("pr-10");
    expect(html).not.toContain("复制代码</span>");
  });

  it("keeps aria-controls connected when an empty value is initially expanded", async () => {
    const html = await renderCodeBlock({ value: null, label: "空值", collapsible: true, defaultExpanded: true });
    const contentId = html.match(/aria-controls="([^"]+)"/)?.[1];

    expect(html).toContain('aria-expanded="true"');
    expect(contentId).toBeTruthy();
    expect(html).toContain(`id="${contentId}"`);
    expect(html).toContain('data-slot="empty-value"');
    expect(html).not.toContain('data-slot="copy-btn"');
    expect(html).not.toContain("复制 空值");
  });

  it("offers accessible download actions and keeps code left-to-right", async () => {
    const html = await renderCodeBlock({
      value: "enabled: true",
      language: "yaml",
      download: true,
      downloadFilename: "config.yaml",
      downloadLabel: "下载配置",
    });

    expect(html).toContain('data-slot="download-btn"');
    expect(html).toContain('aria-label="下载配置"');
    expect(html).toContain('dir="ltr"');
    expect(html).toContain("language-yaml");
    expect(html).toContain("pr-16");
  });

  it("keeps copy-only overlay layout when the unused download filename flag is set", async () => {
    const html = await renderCodeBlock({ value: "text", downloadShowFilename: true });

    expect(html).toContain("absolute");
    expect(html).toContain("pr-10");
    expect(html).not.toContain('data-slot="download-btn"');
  });

  it("escapes highlighted source text during SSR", async () => {
    const html = await renderCodeBlock({ value: '<script>alert("x")</script>', language: "unknown" });

    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain('<script>alert("x")</script>');
  });

  it("omits the content id while collapsed and honors accessible label overrides", async () => {
    const html = await renderCodeBlock({
      value: "const value = 1;",
      label: "源码",
      collapsible: true,
      copyLabel: "复制指定源码",
      expandLabel: "展开指定源码",
      collapseLabel: "收起指定源码",
    });

    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('data-slot="code-block-toggle"');
    expect(html).toContain('type="button"');
    expect(html).toContain(">源码</span>");
    expect(html).not.toContain("aria-controls=");
    expect(html).not.toContain("<pre");
    expect(html).toContain('aria-label="展开指定源码"');
    expect(html).toContain('aria-label="复制指定源码"');
  });
});
