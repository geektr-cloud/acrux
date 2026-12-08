import type { App, Component } from "vue";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clickTestNode,
  findTestButton,
  findTestNodes,
  flushTestRender,
  mountTestComponent,
  testText,
} from "../../../testing/renderer";
import { useFormModel } from "./utils";

vi.mock("../../ui/card", async () => {
  const { defineComponent, h } = await import("vue");
  const passthrough = (name: string) =>
    defineComponent({
      name,
      setup(_, { slots }) {
        return () => h("div", slots.default?.());
      },
    });
  return { Card: passthrough("Card"), CardContent: passthrough("CardContent") };
});

vi.mock("../base", async () => {
  const { defineComponent, h } = await import("vue");
  const { createAsyncLoaderRetry } = await vi.importActual<typeof import("../base/async")>("../base/async");
  return {
    createAsyncLoaderRetry,
    Text: defineComponent({
      name: "TestTextMock",
      setup(_, { attrs, slots }) {
        return () => h("p", attrs, slots.default?.());
      },
    }),
  };
});

vi.mock("../display", async () => {
  const { defineAsyncView } = await vi.importActual<typeof import("../display/asyncView")>("../display/asyncView");
  return { defineAsyncView };
});

vi.mock("../display/AsyncError.vue", async () => {
  const { defineComponent, h } = await import("vue");
  return {
    default: defineComponent({
      name: "AsyncError",
      props: {
        error: { type: null, default: undefined },
        title: { type: String, required: true },
        retryLabel: { type: String, required: true },
      },
      emits: ["retry"],
      setup(props, { emit }) {
        return () =>
          h("div", { role: "alert" }, [
            h("span", `${props.title}：${props.error instanceof Error ? props.error.message : ""}`),
            h("button", { type: "button", onClick: () => emit("retry") }, props.retryLabel),
          ]);
      },
    }),
  };
});

const modalState = vi.hoisted(() => ({
  component: undefined as Component | undefined,
  open: vi.fn(async () => "opened"),
  close: vi.fn(async () => "closed"),
  destroy: vi.fn(),
}));

vi.mock("../../ui/spinner", async () => {
  const { defineComponent, h } = await import("vue");
  return {
    Spinner: defineComponent({
      name: "TestSpinnerMock",
      setup: () => () => h("svg", { "data-slot": "spinner", "aria-hidden": "true" }),
    }),
  };
});

vi.mock("vue-final-modal", async () => {
  const { defineComponent, h } = await import("vue");
  return {
    useModal: (options: { component: Component }) => {
      modalState.component = options.component;
      return { open: modalState.open, close: modalState.close, destroy: modalState.destroy };
    },
    VueFinalModal: defineComponent({
      name: "VueFinalModal",
      setup(_, { slots }) {
        return () => h("section", slots.default?.());
      },
    }),
  };
});

const apps: App[] = [];

beforeEach(() => {
  vi.clearAllMocks();
  modalState.component = undefined;
});

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
});

const mountForm = (loader: Parameters<typeof useFormModel>[0], onClosed?: () => void) => {
  const unrelatedUpdate = ref(0);
  const Host = defineComponent({
    setup() {
      useFormModel(loader, {
        title: "编辑器",
        loadingText: "编辑器载入中",
        errorText: "编辑器加载失败",
        retryLabel: "重新加载编辑器",
        onClosed,
      });
      return () =>
        h("div", [h("span", String(unrelatedUpdate.value)), modalState.component ? h(modalState.component) : null]);
    },
  });
  const mounted = mountTestComponent(Host);
  apps.push(mounted.app);
  return { ...mounted, updateHost: () => (unrelatedUpdate.value += 1) };
};

const createTestForm = (onSetup: () => void) =>
  defineComponent({
    name: "TestForm",
    props: { id: { type: String, default: undefined } },
    emits: ["close"],
    setup(_, { emit }) {
      onSetup();
      return () =>
        h("form", { "data-test": "loaded-form" }, [
          h("span", "已加载表单"),
          h("button", { type: "button", onClick: () => emit("close") }, "关闭表单"),
        ]);
    },
  });

describe("useFormModel async loading", () => {
  it("shows a loading status and preserves the loaded form across unrelated host updates", async () => {
    const formSetup = vi.fn();
    const module = { default: createTestForm(formSetup) };
    let resolveLoader!: (value: typeof module) => void;
    const loader = vi.fn(() => new Promise<typeof module>((resolve) => (resolveLoader = resolve)));
    const mounted = mountForm(loader);

    await flushTestRender();
    const statuses = findTestNodes(mounted.root, (node) => node.props.role === "status");
    expect(statuses.some((node) => testText(node).includes("编辑器载入中"))).toBe(true);
    expect(findTestNodes(mounted.root, (node) => node.props["data-slot"] === "spinner")).toHaveLength(1);

    resolveLoader(module);
    await flushTestRender();
    expect(testText(mounted.root)).toContain("已加载表单");
    expect(formSetup).toHaveBeenCalledOnce();

    mounted.updateHost();
    await nextTick();
    expect(formSetup).toHaveBeenCalledOnce();
    expect(loader).toHaveBeenCalledOnce();
  });

  it("shows a local alert and retries only the failed loader", async () => {
    const formSetup = vi.fn();
    const TestForm = createTestForm(formSetup);
    const loader = vi.fn(async () => {
      if (loader.mock.calls.length === 1) throw new Error("分块下载失败");
      return { default: TestForm };
    });
    const mounted = mountForm(loader);

    await flushTestRender();
    const alerts = findTestNodes(mounted.root, (node) => node.props.role === "alert");
    expect(alerts.some((node) => testText(node).includes("编辑器加载失败"))).toBe(true);
    expect(testText(mounted.root)).toContain("分块下载失败");
    expect(loader).toHaveBeenCalledOnce();

    await clickTestNode(findTestButton(mounted.root, "重新加载编辑器"));

    expect(loader).toHaveBeenCalledTimes(2);
    expect(testText(mounted.root)).toContain("已加载表单");
    expect(testText(mounted.root)).not.toContain("编辑器加载失败");
    expect(formSetup).toHaveBeenCalledOnce();
  });

  it("keeps close events and onClosed working through the retry boundary", async () => {
    const onClosed = vi.fn();
    const TestForm = createTestForm(vi.fn());
    const loader = vi.fn(async () => ({ default: TestForm }));
    const mounted = mountForm(loader, onClosed);
    await flushTestRender();

    await clickTestNode(findTestButton(mounted.root, "关闭表单"));

    expect(modalState.close).toHaveBeenCalledOnce();
    expect(onClosed).toHaveBeenCalledOnce();
  });
});
