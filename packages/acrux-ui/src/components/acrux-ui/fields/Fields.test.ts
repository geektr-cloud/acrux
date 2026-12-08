import type { Component } from "vue";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import * as fieldsExports from "./index";
import { EntitySelect, Select, TextArea } from "./index";
import type { TextAreaCodec } from "./index";

const renderField = (component: Component, props: Record<string, unknown>) =>
  renderToString(
    createSSRApp({
      render: () => h(component, props),
    }),
  );

const tagForSlot = (html: string, slot: string) => {
  const tag = html
    .match(/<[^>]+>/g)
    ?.find((candidate) => !candidate.startsWith("</") && candidate.includes(`data-slot="${slot}"`));
  if (!tag) throw new Error(`Missing rendered tag for ${slot}`);
  return tag;
};

const attribute = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

const compositeFields = [
  {
    name: "Select",
    component: Select as Component,
    baseProps: { items: [{ value: "one", label: "第一项" }] },
    rootSlot: "select-field",
    controlSlot: "select-trigger",
    errorSlot: "select-error",
    defaultError: "加载选项失败",
  },
  {
    name: "EntitySelect",
    component: EntitySelect as Component,
    baseProps: {
      items: [{ id: "one", title: "第一项" }],
      transformFn: (item: { id: string; title: string }) => ({
        id: item.id,
        searchText: item.title,
        title: item.title,
      }),
    },
    rootSlot: "entity-select",
    controlSlot: "entity-select-trigger",
    errorSlot: "entity-select-error",
    defaultError: "加载候选项失败",
  },
] as const;

describe("fields public boundary", () => {
  it("keeps shared accessibility implementation private", () => {
    expect(fieldsExports).not.toHaveProperty("FieldError");
    expect(fieldsExports).not.toHaveProperty("useFieldAccessibility");
  });
});

describe.each(compositeFields)("$name accessibility", (field) => {
  it("routes control aria attrs to the control and preserves other attrs on the root", async () => {
    const html = await renderField(field.component, {
      ...field.baseProps,
      class: "consumer-class",
      "data-probe": `${field.name}-root`,
      "aria-label": `${field.name} 控件`,
      "aria-labelledby": `${field.name}-label`,
      "aria-invalid": "true",
      "aria-describedby": "external-help",
    });
    const root = tagForSlot(html, field.rootSlot);
    const control = tagForSlot(html, field.controlSlot);

    expect(root).toContain("consumer-class");
    expect(attribute(root, "data-probe")).toBe(`${field.name}-root`);
    expect(attribute(control, "data-probe")).toBeUndefined();
    for (const name of ["aria-label", "aria-labelledby", "aria-invalid", "aria-describedby"]) {
      expect(attribute(root, name)).toBeUndefined();
    }
    expect(attribute(control, "aria-label")).toBe(`${field.name} 控件`);
    expect(attribute(control, "aria-labelledby")).toBe(`${field.name}-label`);
    expect(attribute(control, "aria-invalid")).toBe("true");
    expect(attribute(control, "aria-describedby")).toBe("external-help");
    expect(html).not.toContain(`data-slot="${field.errorSlot}"`);
  });

  it("appends the alert error id after caller descriptions and keeps Chinese text overridable", async () => {
    const props = {
      ...field.baseProps,
      status: { loading: false, error: new Error("offline") },
      "aria-describedby": "external-help format-help",
    };
    const html = await renderField(field.component, props);
    const control = tagForSlot(html, field.controlSlot);
    const error = tagForSlot(html, field.errorSlot);
    const errorId = attribute(error, "id");

    expect(errorId).toBeTruthy();
    expect(attribute(control, "aria-describedby")).toBe(`external-help format-help ${errorId}`);
    expect(attribute(error, "role")).toBe("alert");
    expect(error).toContain("mt-1");
    expect(error).toContain("text-destructive");
    expect(error).toContain("text-xs");
    expect(html).toContain(field.defaultError);

    const custom = await renderField(field.component, { ...props, errorText: "自定义加载错误" });
    const customControl = tagForSlot(custom, field.controlSlot);
    const customError = tagForSlot(custom, field.errorSlot);
    const customErrorId = attribute(customError, "id");

    expect(attribute(customControl, "aria-describedby")).toBe(`external-help format-help ${customErrorId}`);
    expect(attribute(customError, "role")).toBe("alert");
    expect(custom).toContain("自定义加载错误");
    expect(custom).not.toContain(field.defaultError);
  });
});

describe("TextArea accessibility", () => {
  it("edits plain text by default", async () => {
    const html = await renderField(TextArea, { modelValue: "plain text" });
    const content = html.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)?.[1];

    expect(content).toBe("plain text");
    expect(html).not.toContain("font-mono");
  });

  it("uses the built-in JSON codec", async () => {
    const html = await renderField(TextArea, { modelValue: { enabled: true }, codec: "json" });
    const content = html.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)?.[1];

    expect(content).toContain("&quot;enabled&quot;: true");
    expect(html).toContain("font-mono");
  });

  it("keeps native attrs on the textarea and only describes existing errors", async () => {
    const html = await renderField(TextArea, {
      id: "payload",
      modelValue: { enabled: true },
      codec: "json",
      class: "consumer-json",
      "data-probe": "json-control",
      "aria-label": "JSON 配置",
      "aria-labelledby": "json-label",
      "aria-invalid": "grammar",
      "aria-describedby": "json-help",
    });
    const root = tagForSlot(html, "text-area");
    const control = tagForSlot(html, "textarea");

    expect(root).toContain("consumer-json");
    expect(attribute(control, "id")).toBe("payload");
    expect(attribute(control, "data-probe")).toBe("json-control");
    expect(attribute(control, "aria-label")).toBe("JSON 配置");
    expect(attribute(control, "aria-labelledby")).toBe("json-label");
    expect(attribute(control, "aria-invalid")).toBe("grammar");
    expect(attribute(control, "aria-describedby")).toBe("json-help");
    expect(html).not.toContain('data-slot="text-area-error"');
    expect(html).not.toContain("payload-error");
  });
});

const numberListCodec: TextAreaCodec<number[]> = {
  format: (value) => value.join(", "),
  parse: (text) => {
    const values = text.split(",").map((part) => Number(part.trim()));
    if (values.some((value) => Number.isNaN(value))) throw new Error("Invalid number");
    return values;
  },
};

describe("TextArea custom codec", () => {
  it("formats a typed model and forwards native attrs to the textarea", async () => {
    const html = await renderField(TextArea as Component, {
      id: "numbers",
      modelValue: [1, 2, 3],
      codec: numberListCodec,
      class: "consumer-serialized",
      "data-probe": "serialized-control",
      "aria-label": "数字列表",
      "aria-describedby": "numbers-help",
    });
    const root = tagForSlot(html, "text-area");
    const control = tagForSlot(html, "textarea");
    const content = html.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)?.[1];

    expect(root).toContain("consumer-serialized");
    expect(content).toBe("1, 2, 3");
    expect(attribute(control, "id")).toBe("numbers");
    expect(attribute(control, "data-probe")).toBe("serialized-control");
    expect(attribute(control, "aria-label")).toBe("数字列表");
    expect(attribute(control, "aria-describedby")).toBe("numbers-help");
    expect(html).not.toContain('data-slot="text-area-error"');
  });
});
