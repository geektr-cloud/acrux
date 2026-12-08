import type { Component, Slot } from "vue";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import * as displayExports from "./index";
import Pem from "./Pem.vue";
import Token from "./Token.vue";
import UUID from "./UUID.vue";
import ValueDisplay from "./ValueDisplay.vue";

const renderValue = (component: Component, props: Record<string, unknown>, slots: Record<string, Slot> = {}) =>
  renderToString(
    createSSRApp({
      render: () => h(component, props, slots),
    }),
  );

const PEM = `-----BEGIN EXAMPLE-----
aGVsbG8=
-----END EXAMPLE-----`;

describe("ValueDisplay", () => {
  it("keeps the shared display shell private", () => {
    expect(displayExports).not.toHaveProperty("ValueDisplay");
  });

  it("renders a raw value with explicit title, copy action, and caller attrs", async () => {
    const html = await renderValue(ValueDisplay, {
      value: "complete-value",
      label: "display-value",
      title: "complete-value",
      copy: true,
      copyLabel: "复制测试值",
      class: "consumer-class",
      "data-slot": "uuid",
      "data-probe": "root",
    });

    expect(html).toContain("display-value");
    expect(html).toContain('title="complete-value"');
    expect(html).toContain('aria-label="复制测试值"');
    expect(html).toContain('data-slot="uuid"');
    expect(html).not.toContain('data-slot="value-display"');
    expect(html).toContain('data-probe="root"');
    expect(html).toContain("consumer-class");
  });

  it("supports badge variants and auto-height custom content", async () => {
    const html = await renderValue(
      ValueDisplay,
      { value: "value", variant: "secondary" },
      { default: () => [h("span", "第一行"), h("span", "第二行")] },
    );

    expect(html).toContain('data-variant="secondary"');
    expect(html).toContain("h-auto");
    expect(html).toContain("whitespace-normal");
    expect(html).toContain("第一行");
    expect(html).toContain("第二行");
    expect(html).not.toContain('data-slot="v-separator"');
  });

  it("hides copy and extension actions for empty values", async () => {
    const html = await renderValue(
      ValueDisplay,
      { value: "", copy: true },
      { actions: () => [h("button", "扩展动作")] },
    );

    expect(html).toContain('data-slot="empty-value"');
    expect(html).not.toContain('data-slot="v-separator"');
    expect(html).not.toContain("扩展动作");
    expect(html).not.toContain("复制");
  });
});

describe("value display adapters", () => {
  it("derives UUID truncation and variants without changing the copied value", async () => {
    const value = "0192f3a4-5b6c-7d8e-9f00-a1b2c3d4e5f6";
    const html = await renderValue(UUID, { value, short: 12, variant: "outline" });

    expect(html).toContain("a1b2c3d4e5f6");
    expect(html).toContain(`title="${value}"`);
    expect(html).toContain('aria-label="复制 UUID"');
    expect(html).toContain('data-variant="outline"');
    expect(html).toContain('data-slot="uuid"');
  });

  it("derives Token masking without exposing the original value in text or title", async () => {
    const value = "sk_live_0123456789abcdefghijklmnopqrstuvwxyz";
    const html = await renderValue(Token, { value, prefix: 4, suffix: 4, variant: "secondary" });

    expect(html).toContain("sk_l");
    expect(html).toContain("wxyz");
    expect(html).toContain("•");
    expect(html).not.toContain(value);
    expect(html).not.toContain(`title="${value}"`);
    expect(html).toContain('data-variant="secondary"');
  });

  it("does not render an empty Token action separator when copy and rotation are absent", async () => {
    const html = await renderValue(Token, { value: "token", copy: false });
    expect(html).not.toContain('data-slot="v-separator"');
  });

  it("derives PEM variants while preserving download and disclosure actions", async () => {
    const html = await renderValue(Pem, {
      value: PEM,
      variant: "ghost",
      copy: true,
      download: "example.pem",
    });

    expect(html).toContain('data-variant="ghost"');
    expect(html).toContain("h-auto");
    expect(html).toContain('aria-label="复制 PEM"');
    expect(html).toContain('aria-label="下载 PEM"');
    expect(html).toContain('aria-label="展开 PEM"');
    expect(html).toContain('data-slot="pem"');
  });
});
