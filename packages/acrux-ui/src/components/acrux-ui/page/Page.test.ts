import type { Component, Slot } from "vue";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { createMemoryHistory, createRouter } from "vue-router";
import { describe, expect, it, vi } from "vitest";
import * as pageExports from "./index";
import { PageDetail, PageEntry } from "./index";

const states = ["loading", "error", "empty", "content"] as const;

const renderPage = (component: Component, props: Record<string, unknown> = {}, slots: Record<string, Slot> = {}) => {
  const app = createSSRApp({
    render: () =>
      h(
        component,
        { title: "示例页面", ...props },
        {
          default: () => [h("p", "页面正文")],
          ...slots,
        },
      ),
  });
  app.use(
    createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/:pathMatch(.*)*", component: { render: () => h("div") } }],
    }),
  );
  return renderToString(app);
};

const expectOnlyState = (html: string, name: "page-entry" | "page-detail", expected: (typeof states)[number]) => {
  for (const state of states) {
    expect(html.includes(`data-slot="${name}-${state}"`)).toBe(state === expected);
  }
};

const shells = [
  {
    name: "PageEntry",
    component: PageEntry,
    slot: "page-entry",
    empty: { items: [] },
    content: { items: [{ id: 1 }] },
  },
  {
    name: "PageDetail",
    component: PageDetail,
    slot: "page-detail",
    empty: { empty: true },
    content: { empty: false },
  },
] as const;

describe("page public boundary", () => {
  it("keeps the internal state module out of the group barrel", () => {
    expect(pageExports).not.toHaveProperty("PageState");
    expect(pageExports).not.toHaveProperty("hasPageListener");
    expect(pageExports).not.toHaveProperty("resolvePageErrorMessage");
  });
});

describe.each(shells)("$name", ({ component, slot, empty, content }) => {
  it("renders loading above error and empty without retry actions", async () => {
    const html = await renderPage(component, {
      ...empty,
      loading: true,
      error: new Error("加载时错误"),
      onRetry: vi.fn(),
    });

    expectOnlyState(html, slot, "loading");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("加载中");
    expect(html).not.toContain("加载时错误");
    expect(html).not.toContain("重试");
    expect(html).not.toContain("刷新");
    expect(html).not.toContain("页面正文");
  });

  it("renders error above empty and includes a listener-gated retry", async () => {
    const html = await renderPage(component, {
      ...empty,
      error: new Error("请求失败"),
      onRetry: vi.fn(),
    });

    expectOnlyState(html, slot, "error");
    expect(html).toContain('role="alert"');
    expect(html).toContain("获取失败");
    expect(html).toContain("请求失败");
    expect(html).toContain("重试");
    expect(html).not.toContain("暂无数据");
    expect(html).not.toContain("页面正文");
  });

  it("renders the empty state without content or an in-state retry action", async () => {
    const html = await renderPage(component, { ...empty, onRetry: vi.fn() });

    expectOnlyState(html, slot, "empty");
    expect(html).toContain("暂无数据");
    expect(html).not.toContain('data-slot="empty-content"');
    expect(html).not.toContain("页面正文");
  });

  it("renders content only when no other state is active", async () => {
    const html = await renderPage(component, content);

    expectOnlyState(html, slot, "content");
    expect(html).toContain("页面正文");
    expect(html).not.toContain('aria-busy="true"');
    expect(html).not.toContain("暂无数据");
  });

  it.each([
    ["Error", new Error("实例错误"), "实例错误"],
    ["message object", { message: "对象错误" }, "对象错误"],
    ["string", "字符串错误", "字符串错误"],
    ["other value", 500, "500"],
  ])("converts %s errors to the default description", async (_type, error, message) => {
    const html = await renderPage(component, { ...content, error });

    expectOnlyState(html, slot, "error");
    expect(html).toContain(message);
    expect(html).toContain("text-destructive");
    expect(html).not.toContain("页面正文");
  });

  it("omits retry without a listener and shows refresh for content with one", async () => {
    const withoutRetry = await renderPage(component, { ...content, error: new Error("请求不可用") });
    expect(withoutRetry).not.toContain("重试");
    expect(withoutRetry).not.toContain("刷新");

    const withRetry = await renderPage(component, { ...content, onRetry: vi.fn() });
    expectOnlyState(withRetry, slot, "content");
    expect(withRetry).toContain(`aria-label="${slot === "page-entry" ? "刷新" : "重试"}"`);
  });

  it("forwards skeleton, error and empty slots over the default expressions", async () => {
    const loading = await renderPage(
      component,
      { ...content, loading: true },
      { skeleton: () => [h("p", { "data-custom": "skeleton" }, "自定义骨架")] },
    );
    expect(loading).toContain('data-custom="skeleton"');
    expect(loading).not.toContain('data-slot="skeleton"');

    const failure = await renderPage(
      component,
      { ...content, error: new Error("默认错误") },
      { error: () => [h("p", { "data-custom": "error" }, "自定义错误")] },
    );
    expect(failure).toContain('data-custom="error"');
    expect(failure).not.toContain("默认错误");
    expect(failure).not.toContain("获取失败");

    const blank = await renderPage(component, empty, {
      empty: () => [h("p", { "data-custom": "empty" }, "自定义空态")],
    });
    expect(blank).toContain('data-custom="empty"');
    expect(blank).not.toContain("暂无数据");
    expect(blank).not.toContain('data-slot="empty"');
  });
});

describe("PageDetail layout", () => {
  it("adds vertical spacing between stacked content cards", async () => {
    const html = await renderPage(
      PageDetail,
      { empty: false },
      { default: () => [h("article", "第一张卡片"), h("article", "第二张卡片")] },
    );

    expect(html).toMatch(/data-slot="page-detail-content" class="[^"]*flex flex-col gap-4/);
  });
});

describe("PageEntry toolbar", () => {
  it("keeps the toolbar visible when the collection is empty", async () => {
    const html = await renderPage(
      PageEntry,
      { items: [] },
      { toolbar: () => [h("div", { "data-custom": "toolbar" }, "节点来源")] },
    );

    expectOnlyState(html, "page-entry", "empty");
    expect(html).toContain('data-custom="toolbar"');
    expect(html).toContain("节点来源");
  });
});

describe("PageEntry create intent", () => {
  it("shows the empty-state create action only when a listener exists", async () => {
    const withoutCreate = await renderPage(PageEntry, { items: [], onCreate: undefined });
    expectOnlyState(withoutCreate, "page-entry", "empty");
    expect(withoutCreate).not.toContain("新建");
    expect(withoutCreate).not.toContain('data-slot="empty-content"');

    const withCreate = await renderPage(PageEntry, { items: [], onCreate: vi.fn() });
    expectOnlyState(withCreate, "page-entry", "empty");
    expect(withCreate).toContain('aria-label="新建"');
    expect(withCreate).toContain('data-slot="empty-content"');
    expect(withCreate).toContain("新建");
  });
});
