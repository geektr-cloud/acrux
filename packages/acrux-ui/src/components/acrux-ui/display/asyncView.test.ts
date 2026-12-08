import type { App } from "vue";
import { defineComponent, h } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clickTestNode,
  findTestButton,
  findTestNodes,
  flushTestRender,
  mountTestComponent,
  testText,
} from "../../../testing/renderer";
import { defineAsyncView } from "./asyncView";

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

vi.mock("../../ui/spinner", async () => {
  const { defineComponent, h } = await import("vue");
  return {
    Spinner: defineComponent({
      name: "TestSpinnerMock",
      setup: () => () => h("svg", { "data-slot": "spinner", "aria-hidden": "true" }),
    }),
  };
});

vi.mock("./AsyncError.vue", async () => {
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

const apps: App[] = [];

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
});

describe("defineAsyncView", () => {
  it("shows a loading status before rendering the loaded component", async () => {
    const Content = defineComponent({
      name: "AsyncContent",
      setup: () => () => h("div", "已加载内容"),
    });
    const module = { default: Content };
    let resolveLoader!: (value: typeof module) => void;
    const loader = vi.fn(() => new Promise<typeof module>((resolve) => (resolveLoader = resolve)));
    const View = defineAsyncView(loader, { loadingText: "编辑器载入中" });
    const mounted = mountTestComponent(View);
    apps.push(mounted.app);

    await flushTestRender();
    const statuses = findTestNodes(mounted.root, (node) => node.props.role === "status");
    expect(statuses.some((node) => testText(node).includes("编辑器载入中"))).toBe(true);
    expect(findTestNodes(mounted.root, (node) => node.props["data-slot"] === "spinner")).toHaveLength(1);

    resolveLoader(module);
    await flushTestRender();
    expect(testText(mounted.root)).toContain("已加载内容");
    expect(loader).toHaveBeenCalledOnce();
  });

  it("shows a local error and retries only the failed loader", async () => {
    const Content = defineComponent({
      name: "AsyncContent",
      setup: () => () => h("div", "重试后的内容"),
    });
    const loader = vi.fn(async () => {
      if (loader.mock.calls.length === 1) throw new Error("分块下载失败");
      return { default: Content };
    });
    const View = defineAsyncView(loader, { errorText: "编辑器加载失败", retryLabel: "重新加载编辑器" });
    const mounted = mountTestComponent(View);
    apps.push(mounted.app);

    await flushTestRender();
    expect(testText(mounted.root)).toContain("编辑器加载失败");
    expect(testText(mounted.root)).toContain("分块下载失败");
    expect(loader).toHaveBeenCalledOnce();

    await clickTestNode(findTestButton(mounted.root, "重新加载编辑器"));

    expect(loader).toHaveBeenCalledTimes(2);
    expect(testText(mounted.root)).toContain("重试后的内容");
    expect(testText(mounted.root)).not.toContain("编辑器加载失败");
  });
});
