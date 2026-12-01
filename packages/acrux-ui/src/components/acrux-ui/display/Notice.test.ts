import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import Notice from "./Notice.vue";

const tones = [
  { tone: "info", token: "info", role: "status" },
  { tone: "success", token: "success", role: "status" },
  { tone: "warning", token: "warning", role: "status" },
  { tone: "error", token: "destructive", role: "alert" },
] as const;

const filledCases = tones.flatMap((item) => [
  { ...item, filled: false, backgroundClass: "bg-transparent" },
  { ...item, filled: true, backgroundClass: `bg-${item.token}/1` },
]);

describe("Notice", () => {
  it.each(filledCases)(
    "uses $token accents with filled=$filled without coloring the $tone description",
    async ({ tone, token, role, filled, backgroundClass }) => {
      const html = await renderToString(
        createSSRApp({
          render: () => h(Notice, { tone, filled, title: `${tone} 标题` }, { default: () => "中性正文" }),
        }),
      );

      expect(html).toContain(`role="${role}"`);
      expect(html).toContain(`border-${token}/30`);
      expect(html).toContain(backgroundClass);
      expect(html).toContain(`[&amp;&gt;svg]:text-${token}`);
      expect(html).toContain(`[&amp;&gt;[data-slot=alert-title]]:text-${token}`);
      expect(html).toMatch(/data-slot="alert-description" class="[^"]*text-muted-foreground/);
      expect(html).not.toContain("bg-muted/20");
      expect(html).not.toContain("bg-destructive/10");
      expect(html).not.toContain("alert-description]:text-destructive/90");
    },
  );

  it("keeps the icon, border, neutral description, and explicit role without a title", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => h(Notice, { tone: "error", role: "status" }, { default: () => "中性正文" }),
      }),
    );

    expect(html).toContain('role="status"');
    expect(html).not.toContain('data-slot="alert-title"');
    expect(html).toContain("border-destructive/30");
    expect(html).toContain("bg-transparent");
    expect(html).not.toContain("bg-destructive/1");
    expect(html).toContain("[&amp;&gt;svg]:text-destructive");
    expect(html).toMatch(/data-slot="alert-description" class="[^"]*text-muted-foreground/);
  });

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
