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
  await expect(page).toHaveTitle("Icon · Acrux UI | Acrux");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Lucide 图标适配、尺寸与可访问语义。",
  );
  expect(errors).toEqual([]);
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
  await page.goto("/packages/core");
  await expect(page.getByRole("heading", { name: "useCursorCollection(options)" })).toBeVisible();
  await page.goto("/packages/server");
  await expect(page.getByRole("heading", { name: "crudBase(options)" })).toBeVisible();
});
