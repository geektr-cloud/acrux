import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const key of [
  "base/icon",
  "display/code-block",
  "display/copy-tag",
  "display/link",
  "display/token",
  "fields/select",
  "actions/form-shell",
  "actions/stepper",
  "primitives/button",
  "primitives/field",
  "primitives/table",
]) {
  test(`${key} 关键可访问性`, async ({ page }) => {
    await page.goto(`/components/${key}`);
    await expect(page.locator("[data-preview-theme=light] [data-scenario]").first()).toBeVisible();
    const result = await new AxeBuilder({ page })
      .include(".acrux-preview")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(result.violations).toEqual([]);
  });
}
