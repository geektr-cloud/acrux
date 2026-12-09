import { expect, test } from "@playwright/test";
import { componentManifest } from "../../.vitepress/catalog/manifest";

test("首页、组件总览与参考页导航", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("link", { name: "浏览组件与状态" }).click();
  await expect(page).toHaveURL(/\/components\/?$/);
  await expect(page.getByRole("heading", { name: "Acrux UI 组件参考" })).toBeVisible();
  const sidebar = page.getByRole("navigation", { name: "Sidebar Navigation" });
  await expect(sidebar.locator('a[href^="/components/"]')).toHaveCount(componentManifest.length + 1);
  await sidebar.getByRole("link", { name: "Icon", exact: true }).click();
  await expect(page).toHaveURL(/\/components\/base\/icon\/?$/);
  await expect(page.locator("#params-title")).toContainText("Icon");
  await expect(page.locator("#params-title")).toHaveCSS("font-size", "40px");
  await expect(page.locator(".component-reference-summary")).toHaveCSS("padding-left", "16px");
  await expect(page.locator(".component-reference-summary")).toHaveCSS("padding-right", "16px");
  await expect(page.locator(".component-reference-section").first()).toHaveAttribute(
    "aria-labelledby",
    "reference-states",
  );
  await expect(page).toHaveTitle("Icon · Acrux UI | Acrux");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Lucide 图标适配、尺寸与可访问语义。",
  );
  expect(errors).toEqual([]);
});

test("Primitive 按应用职责分流到五组 sidebar", async ({ page }) => {
  await page.goto("/components/primitives/button");
  await expect(page.locator(".component-reference-key code")).toHaveText("base/button");
  const sidebar = page.getByRole("navigation", { name: "Sidebar Navigation" });
  await expect(sidebar.getByText("Primitives · 基础原语", { exact: true })).toHaveCount(0);
  for (const [group, title, href] of [
    ["Base · 行为原语", "Button", "/components/primitives/button"],
    ["Display · 数据呈现", "Alert", "/components/primitives/alert"],
    ["Fields · 值编辑与选择", "Select", "/components/primitives/select"],
    ["Page · 页面布局与四态", "Empty", "/components/primitives/empty"],
    ["Actions · 多步流程", "Field", "/components/primitives/field"],
  ] as const) {
    const link = sidebar.locator(`a[href="${href}"]`);
    if (!(await link.isVisible())) await sidebar.getByText(group, { exact: true }).click();
    await expect(link).toBeVisible();
    await expect(link).toHaveText(title);
  }
});

test("指南与包参考不再包含占位页", async ({ page }) => {
  for (const path of [
    "/guide/",
    "/guide/getting-started",
    "/packages/core",
    "/packages/server",
    "/packages/ui",
    "/packages/registry",
    "/components/",
  ]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.getByText("占位内容", { exact: false })).toHaveCount(0);
  }

  await page.goto("/guide/getting-started");
  await expect(page.getByRole("heading", { name: "1. 安装 core" })).toBeVisible();
  await page.goto("/guide/");
  await expect(page.getByRole("heading", { name: "选择公共包与分发方式" })).toBeVisible();
  await page.goto("/packages/core");
  await expect(page.getByRole("heading", { name: "useCursorCollection(options)" })).toBeVisible();
  await page.goto("/packages/server");
  await expect(page.getByRole("heading", { name: "共享基础选项与端点" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "crudBase(options)" })).toBeVisible();
  await page.goto("/packages/ui");
  await expect(page.getByRole("heading", { name: /^Display/ })).toBeVisible();
  await page.goto("/packages/registry");
  await expect(page.getByRole("heading", { name: "合并 registry 更新" })).toBeVisible();
});

test("State Matrix 使用单实例主题切换", async ({ page }) => {
  await page.goto("/components/base/icon");
  await expect(page.locator("[data-preview-theme]")).toHaveCount(1);
  const controls = page.locator(".component-reference-preview-controls");
  const light = controls.getByRole("button", { name: "Light", exact: true });
  const dark = controls.getByRole("button", { name: "Dark", exact: true });

  await expect(dark).toHaveAttribute("aria-pressed", "true");
  await light.click();
  await expect(light).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-preview-theme=light] [data-scenario]").first()).toBeVisible();
  await expect(page.locator("[data-preview-theme]")).toHaveCount(1);

  await dark.click();
  await expect(dark).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-preview-theme=dark] [data-scenario]").first()).toBeVisible();
});

test("参考页使用紧凑工具栏、稳定锚点和收紧的源码间距", async ({ page }) => {
  await page.goto("/components/fields/choice-group");
  await expect(page.getByText("本页帮助你在 Vue 应用中使用", { exact: false })).toHaveCount(0);
  await expect(page.getByText("每个场景独立初始化", { exact: false })).toHaveCount(0);
  await expect(page.getByText("选择版本化 npm 依赖", { exact: false })).toHaveCount(0);
  await expect(page.getByText("下表列出本页组件", { exact: false })).toHaveCount(0);
  await expect(page.getByText("以下代码直接读取本页", { exact: false })).toHaveCount(0);
  const link = page.getByRole("link", { name: "带背景框单选", exact: true });
  await expect(page.locator(".component-reference-preview-toolbar")).toHaveCSS("height", "34px");
  await expect(page.locator(".component-reference-scenario-nav ul")).toHaveCSS("margin-top", "0px");
  await expect(page.locator(".component-reference-scenario-nav ul")).toHaveCSS("margin-bottom", "0px");
  await expect(page.locator(".component-reference-scenario-nav li + li").first()).toHaveCSS("margin-top", "0px");
  await expect(link).toHaveCSS("font-size", "12px");
  await expect(link).toHaveCSS("height", "24px");
  await expect(page.getByRole("button", { name: "Dark", exact: true })).toHaveCSS("height", "24px");
  await link.click();
  await expect(page).toHaveURL(/#reference-scenario-single-framed$/);
  const target = page.locator("#reference-scenario-single-framed");
  await expect(target).toBeVisible();
  await page.getByRole("button", { name: "Light", exact: true }).click();
  await expect(page).toHaveURL(/#reference-scenario-single-framed$/);
  await expect(target).toBeVisible();
  await expect(page.locator(".component-reference-source")).toHaveCSS("row-gap", "8px");
});

test("参考页工具栏视觉 @visual", async ({ page }) => {
  await page.goto("/components/fields/choice-group");
  const toolbar = page.locator(".component-reference-preview-toolbar");
  await expect(toolbar).toBeVisible();
  await expect(toolbar).toHaveScreenshot("reference-preview-toolbar.png", { animations: "disabled" });
});

test("参考页默认左置 registry，代码切换联动安装命令且源码始终展开", async ({ page }) => {
  await page.goto("/components/base/icon");
  const source = page.locator("section[aria-labelledby=reference-source]");
  const npm = source.getByRole("button", { name: "npm", exact: true });
  const registry = source.getByRole("button", { name: "registry", exact: true });

  await expect(source.locator(".component-reference-code-controls button")).toHaveText(["registry", "npm"]);
  await expect(registry).toHaveAttribute("aria-pressed", "true");
  await expect(npm).toHaveAttribute("aria-pressed", "false");
  await expect(source.locator("[data-slot=code-block]").filter({ hasText: "registry 安装" })).toContainText(
    "pnpx shadcn-vue add @acrux/base",
  );
  const registrySource = source.locator("[data-slot=code-block]").filter({ hasText: "registry 源码" });
  await expect(registrySource.locator("[data-slot=code-block-toggle]")).toHaveCount(0);
  await expect(registrySource.locator("pre")).toBeVisible();
  await expect(registrySource.locator("pre")).toHaveCSS("max-height", "384px");
  await expect(registrySource.locator("pre")).toContainText("@/components/acrux-ui/base");
  await expect(registrySource.locator('code span[style*="--shiki-light"]').first()).toBeAttached();

  await npm.click();
  await expect(npm).toHaveAttribute("aria-pressed", "true");
  await expect(registry).toHaveAttribute("aria-pressed", "false");
  await expect(source.locator("[data-slot=code-block]").filter({ hasText: "npm 安装" })).toContainText(
    "pnpm add @geektr.cloud/acrux-ui",
  );
  const npmSource = source.locator("[data-slot=code-block]").filter({ hasText: "npm 源码" });
  await expect(npmSource.locator("[data-slot=code-block-toggle]")).toHaveCount(0);
  await expect(npmSource.locator("pre")).toBeVisible();
  await expect(npmSource.locator("pre")).toHaveCSS("max-height", "384px");
  await expect(npmSource.locator('code span[style*="--shiki-light"]').first()).toBeAttached();
  await expect(source.getByRole("button", { name: /下载/ })).toHaveCount(0);

  await page.goto("/components/primitives/select");
  await expect(page.locator("#params-title")).toHaveText("Select");
  await expect(page.locator(".component-reference-key code")).toHaveText("fields/select");
  const primitiveSource = page.locator("section[aria-labelledby=reference-source]");
  await expect(primitiveSource.getByRole("button", { name: "registry", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(primitiveSource.locator("[data-slot=code-block]").filter({ hasText: "registry 安装" })).toContainText(
    "pnpx shadcn-vue add select",
  );
});

test("组件页与普通文档保留锚点、行内代码间距和正文排版", async ({ page }) => {
  await page.goto("/components/base/download-btn");
  await expect(page.locator("#params-title .header-anchor")).toHaveCSS("margin-left", /^-\d/);
  const referenceKey = page.locator(".component-reference-key code");
  await expect(referenceKey).toHaveCSS("display", "inline");
  const normalCodeHeight = await page.evaluate(() => {
    const probe = document.createElement("span");
    const code = document.createElement("code");
    probe.style.lineHeight = "normal";
    code.textContent = "size probe";
    probe.append(code);
    document.querySelector(".vp-doc")?.append(probe);
    const height = code.getBoundingClientRect().height;
    probe.remove();
    return height;
  });
  const keyHeight = await referenceKey.evaluate((element) => element.getBoundingClientRect().height);
  expect(keyHeight).toBeCloseTo(normalCodeHeight, 2);

  await page.goto("/guide/");
  await expect(page.locator(".vp-doc h1")).toHaveCSS("font-size", "32px");
  const firstParagraph = page.locator(".vp-doc p").first();
  await expect(firstParagraph).toHaveCSS("margin-top", "16px");
  await expect(firstParagraph).toHaveCSS("margin-bottom", "16px");
  const inlineCode = page.locator(".vp-doc :not(pre) > code").first();
  await expect(inlineCode).toHaveCSS("padding-left", "6px");
  await expect(inlineCode).toHaveCSS("padding-right", "6px");
});
