import { expect, test } from "@playwright/test";
import { componentKey, componentManifest } from "../../.vitepress/catalog/manifest";

for (const descriptor of componentManifest) {
  const key = componentKey(descriptor.group, descriptor.id);

  test(`${key} 完整状态矩阵 @visual`, async ({ page }) => {
    const browserProblems: string[] = [];
    page.on("console", (message) => {
      const text = message.text();
      const expected = descriptor.expectedConsoleErrors?.some((fragment) => text.includes(fragment));
      if ((message.type() === "error" || /hydration/i.test(text)) && !expected) browserProblems.push(text);
    });
    page.on("pageerror", (error) => browserProblems.push(error.message));

    await page.clock.setFixedTime(new Date("2024-01-03T00:00:00.000Z"));
    const response = await page.goto(`/components/${key}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("#params-title")).toContainText(descriptor.title);
    await expect(page.locator("[data-preview-theme]")).toHaveCount(1);
    await expect(page.locator("[data-preview-theme=dark] [data-scenario]").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({
      content: ".VPNav, .VPSidebar, .VPLocalNav { visibility: hidden !important; }",
    });

    for (const viewport of [
      { name: "desktop", width: 1280, height: 900 },
      { name: "mobile", width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const theme of ["dark", "light"] as const) {
        const label = theme === "dark" ? "Dark" : "Light";
        const toggle = page
          .locator(".component-reference-preview-controls")
          .getByRole("button", { name: label, exact: true });
        await toggle.click();
        await expect(toggle).toHaveAttribute("aria-pressed", "true");
        const matrix = page.locator(`[data-preview-theme=${theme}]`);
        await expect(matrix).toBeVisible();
        const contents = matrix.locator(".component-scenario-content");
        for (const content of await contents.all()) {
          expect(
            await content.evaluate((element) => element.children.length > 0 || Boolean(element.textContent?.trim())),
            "每个声明场景都必须渲染实际内容",
          ).toBe(true);
        }
        await expect(matrix).toHaveScreenshot(`${descriptor.group}-${descriptor.id}-${theme}-${viewport.name}.png`, {
          animations: "disabled",
          caret: "hide",
        });
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        "页面不能在视口外产生横向溢出",
      ).toBe(true);
    }

    expect(browserProblems).toEqual([]);
  });
}
