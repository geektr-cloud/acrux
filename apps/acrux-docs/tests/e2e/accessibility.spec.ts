import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const key of [
  "base/icon",
  "display/code-block",
  "display/copy-tag",
  "display/link",
  "display/token",
  "display/uuid",
  "display/pem",
  "fields/select",
  "fields/entity-select",
  "fields/multi-line-input",
  "fields/text-area",
  "actions/form-shell",
  "actions/stepper",
  "auth/auth-login",
  "auth/pubkey-client",
  "primitives/button",
  "primitives/field",
  "primitives/table",
  "primitives/input",
  "primitives/textarea",
  "primitives/combobox",
  "primitives/tags-input",
  "primitives/switch",
]) {
  test(`${key} 关键可访问性`, async ({ page }) => {
    await page.goto(`/components/${key}`);
    for (const theme of ["Dark", "Light"]) {
      const toggle = page
        .locator(".component-reference-preview-controls")
        .getByRole("button", { name: theme, exact: true });
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(`[data-preview-theme=${theme.toLowerCase()}] [data-scenario]`).first()).toBeVisible();
      const result = await new AxeBuilder({ page })
        .include(".acrux-preview")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(result.violations).toEqual([]);
    }
  });
}
