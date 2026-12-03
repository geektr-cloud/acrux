import { createSSRApp, h, reactive } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it, vi } from "vitest";
import FormShell from "./FormShell.vue";
import { canSubmitForm, focusFirstInvalidField, runFormSubmission } from "./form";

describe("form submission", () => {
  it("does not submit or close when validation fails", async () => {
    const submit = vi.fn();
    const result = await runFormSubmission({ error: undefined }, async () => false, submit);

    expect(result).toEqual({ type: "invalid" });
    expect(submit).not.toHaveBeenCalled();
  });

  it("keeps the form open when submit records an error", async () => {
    const error = new Error("保存失败");
    const status = { error: undefined as unknown };
    const result = await runFormSubmission(
      status,
      async () => true,
      async () => {
        status.error = error;
      },
    );

    expect(result).toEqual({ type: "error", error });
  });

  it("closes only after a successful submit with no status error", async () => {
    const validate = vi.fn(async () => true);
    const submit = vi.fn(async () => undefined);
    const result = await runFormSubmission({ error: undefined }, validate, submit);

    expect(result).toEqual({ type: "success" });
    expect(validate).toHaveBeenCalledOnce();
    expect(submit).toHaveBeenCalledOnce();
  });

  it("rejects duplicate attempts and attempts while externally loading", () => {
    expect(canSubmitForm(false, false)).toBe(true);
    expect(canSubmitForm(true, false)).toBe(false);
    expect(canSubmitForm(false, true)).toBe(false);
    expect(canSubmitForm(true, true)).toBe(false);
  });

  it("focuses the first control in an invalid field", () => {
    const control = { focus: vi.fn() };
    const field = { querySelector: vi.fn(() => control) };
    const form = { querySelector: vi.fn(() => field) };

    focusFirstInvalidField(form as unknown as HTMLFormElement);

    expect(form.querySelector).toHaveBeenCalledWith('[data-invalid="true"]');
    expect(control.focus).toHaveBeenCalledOnce();
  });

  it.each(["validate", "submit"] as const)("returns an error when %s throws", async (command) => {
    const error = new Error(`${command} exploded`);
    const validate = async () => {
      if (command === "validate") throw error;
      return true;
    };
    const submit = async () => {
      if (command === "submit") throw error;
    };

    await expect(runFormSubmission({ error: undefined }, validate, submit)).resolves.toEqual({
      type: "error",
      error,
    });
  });
});

const renderForm = (props: Record<string, unknown> = {}) =>
  renderToString(
    createSSRApp({
      render: () =>
        h(
          FormShell,
          {
            title: "编辑 Memo",
            status: reactive({ loading: false, error: undefined as unknown }),
            submit: async () => undefined,
            ...props,
          },
          { default: () => h("input", { id: "title", "aria-label": "标题" }) },
        ),
    }),
  );

describe("FormShell", () => {
  it("renders native form semantics and a responsive field shell", async () => {
    const html = await renderForm({ class: "custom-form", "data-test": "editor" });

    expect(html).toContain("<form");
    expect(html).toContain("novalidate");
    expect(html).toContain("aria-labelledby=");
    expect(html).toContain("w-full max-w-md");
    expect(html).not.toContain(" w-md");
    expect(html).toContain("custom-form");
    expect(html).toContain('data-test="editor"');
    expect(html).toContain("<fieldset");
    expect(html).toContain("<legend");
    expect(html).toContain('data-slot="field-group"');
    expect(html).toContain('aria-label="标题"');
    expect(html.match(/type="submit"/g)).toHaveLength(1);
    expect(html.match(/type="button"/g)).toHaveLength(1);
    expect(html).toContain("保存");
    expect(html).toContain("取消");
  });

  it("announces save errors through Notice", async () => {
    const html = await renderForm({ status: reactive({ loading: false, error: new Error("网络失败") }) });

    expect(html).toContain('role="alert"');
    expect(html).toContain("保存失败");
    expect(html).toContain("网络失败");
  });

  it("disables both actions and exposes busy state while loading", async () => {
    const html = await renderForm({ status: reactive({ loading: true, error: undefined }) });

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("保存中…");
    expect(html.match(/<button[^>]*disabled/g)).toHaveLength(2);
  });
});
