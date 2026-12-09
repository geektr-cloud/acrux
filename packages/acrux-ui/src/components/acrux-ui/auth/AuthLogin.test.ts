import type { App } from "vue";
import { defineComponent, h, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { findTestNodes, flushTestRender, mountTestComponent, testText, type TestNode } from "../../../testing/renderer";
import AuthLogin from "./AuthLogin.vue";

vi.mock("../../ui/input", async () => {
  const { defineComponent, h } = await import("vue");
  return {
    Input: defineComponent({
      name: "TestInput",
      inheritAttrs: false,
      props: { modelValue: { type: [String, Number], default: "" } },
      emits: ["update:modelValue"],
      setup(props, { attrs, emit }) {
        return () =>
          h("input", {
            ...attrs,
            value: props.modelValue,
            onInput: (event: Event) => emit("update:modelValue", (event.target as HTMLInputElement).value),
          });
      },
    }),
  };
});

const apps: App[] = [];

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
});

const mountLogin = (props: Record<string, unknown> = {}) => {
  const mounted = mountTestComponent(AuthLogin, props);
  apps.push(mounted.app);
  return mounted;
};

const findOne = (root: TestNode, predicate: (node: TestNode) => boolean): TestNode => {
  const node = findTestNodes(root, predicate)[0];
  if (!node) throw new Error("Test node not found");
  return node;
};

const updateInput = async (root: TestNode, autocomplete: string, value: string) => {
  const input = findOne(root, (node) => node.type === "input" && node.props.autocomplete === autocomplete);
  const handler = input.props.onInput;
  if (typeof handler !== "function") throw new Error(`Input handler not found: ${autocomplete}`);
  handler({ target: { value } });
  await flushTestRender();
};

const submit = async (root: TestNode) => {
  const form = findOne(root, (node) => node.props["data-slot"] === "form");
  const handler = form.props.onSubmit;
  if (typeof handler !== "function") throw new Error("Submit handler not found");
  const event = { preventDefault: vi.fn() };
  handler(event);
  await flushTestRender();
  expect(event.preventDefault).toHaveBeenCalledOnce();
};

describe("AuthLogin", () => {
  it("submits edited credentials once while the same-tick lock is held", async () => {
    const onSubmit = vi.fn();
    const { root } = mountLogin({ onSubmit });

    await updateInput(root, "username", "root");
    await updateInput(root, "current-password", "secret");
    await submit(root);
    await submit(root);

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledWith({ username: "root", password: "secret" });
  });

  it("rejects incomplete and busy submissions and exposes disabled controls", async () => {
    const incompleteSubmit = vi.fn();
    const incomplete = mountLogin({ username: "root", onSubmit: incompleteSubmit });
    await submit(incomplete.root);
    expect(incompleteSubmit).not.toHaveBeenCalled();

    const busySubmit = vi.fn();
    const busy = mountLogin({ username: "root", password: "secret", loading: true, onSubmit: busySubmit });
    const button = findOne(busy.root, (node) => node.props["data-slot"] === "submit");
    const form = findOne(busy.root, (node) => node.props["data-slot"] === "form");

    expect(button.props.disabled).toBe(true);
    expect(form.props["aria-busy"]).toBe(true);
    expect(testText(button)).toContain("登录中…");
    await submit(busy.root);
    expect(busySubmit).not.toHaveBeenCalled();
  });

  it("focuses and announces a newly introduced error", async () => {
    const error = ref<string | null>(null);
    const Host = defineComponent({
      setup: () => () => h(AuthLogin, { error: error.value }),
    });
    const mounted = mountTestComponent(Host);
    apps.push(mounted.app);
    const alert = findOne(mounted.root, (node) => node.props["data-slot"] === "error");

    expect(alert.focused).toBe(false);
    error.value = "用户名或密码错误";
    await flushTestRender();

    expect(alert.focused).toBe(true);
    expect(alert.props.role).toBe("alert");
    expect(alert.props.tabindex).toBe("-1");
    expect(testText(alert)).toContain("用户名或密码错误");
  });
});
