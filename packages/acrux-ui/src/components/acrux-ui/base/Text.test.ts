import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import Text from "./Text.vue";

const renderText = (props: Record<string, unknown> = {}, content = "示例文本") =>
  renderToString(
    createSSRApp({
      render: () => h(Text, props, { default: () => content }),
    }),
  );

const variants = [
  ["h1", "h1", "text-2xl"],
  ["h2", "h2", "text-xl"],
  ["h3", "h3", "text-lg"],
  ["h4", "h4", "text-base"],
  ["body", "p", "leading-relaxed"],
  ["lead", "p", "text-sm"],
  ["large", "div", "text-sm"],
  ["small", "small", "leading-none"],
  ["muted", "p", "text-muted-foreground"],
  ["blockquote", "blockquote", "border-l-2"],
  ["list", "ul", "list-disc"],
  ["inlineCode", "code", "rounded-none"],
] as const;

describe("Text", () => {
  it("defaults to a single p root", async () => {
    const html = await renderText();
    expect(html.startsWith("<p ")).toBe(true);
    expect(html.endsWith("</p>")).toBe(true);
    expect(html.match(/data-slot="text"/g)).toHaveLength(1);
    expect(html).toContain("text-xs");
    expect(html).toContain("leading-relaxed");
  });

  it.each(variants)("renders %s as %s with compact variant classes", async (variant, tag, className) => {
    const html = await renderText({ variant }, variant === "list" ? "列表项" : "示例文本");
    expect(html.startsWith(`<${tag} `)).toBe(true);
    expect(html.endsWith(`</${tag}>`)).toBe(true);
    expect(html).toContain(className);
  });

  it("lets as, attrs and caller classes override the root without a wrapper", async () => {
    const html = await renderText(
      {
        variant: "h1",
        as: "article",
        id: "heading-copy",
        role: "note",
        "aria-label": "排版示例",
        class: "text-sm tracking-normal custom-marker",
      },
      "覆盖示例",
    );

    expect(html.startsWith("<article ")).toBe(true);
    expect(html.endsWith("</article>")).toBe(true);
    expect(html).toContain('id="heading-copy"');
    expect(html).toContain('role="note"');
    expect(html).toContain('aria-label="排版示例"');
    expect(html).toContain("text-sm");
    expect(html).toContain("tracking-normal");
    expect(html).toContain("custom-marker");
    expect(html).not.toContain("text-2xl");
    expect(html).not.toContain("tracking-tight");
    expect(html).not.toContain("<h1");
  });

  it("keeps list items and required inline-code styling", async () => {
    const list = await renderToString(
      createSSRApp({
        render: () => h(Text, { variant: "list" }, { default: () => [h("li", "第一项"), h("li", "第二项")] }),
      }),
    );
    expect(list).toContain("<li>第一项</li>");
    expect(list).toContain("<li>第二项</li>");

    const inlineCode = await renderText({ variant: "inlineCode" }, "pnpm test");
    expect(inlineCode).toContain("rounded-none");
    expect(inlineCode).toContain("bg-muted");
    expect(inlineCode).toContain("font-mono");
    expect(inlineCode).not.toContain("rounded-md");
  });
});
