import { expect, test } from "@playwright/test";
import type { Locator } from "@playwright/test";

const expectVisibleSurface = async (locator: Locator) => {
  const background = await locator.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(background).not.toBe("transparent");
  expect(background).not.toBe("rgba(0, 0, 0, 0)");
};

test("预览保留输入边框、内边距和删除按钮边界", async ({ page }) => {
  await page.goto("/components/fields/multi-line-input");
  const example = page.locator("[data-preview-theme=dark] [data-scenario=multiple]");
  const input = example.getByRole("textbox", { name: "第 1 行", exact: true });
  const remove = example.getByRole("button", { name: "删除第 1 行", exact: true });
  await expect(input).toHaveCSS("border-top-width", "1px");
  await expect(input).toHaveCSS("padding-left", "10px");
  await expect(remove).toHaveCSS("border-top-width", "1px");
  await expectVisibleSurface(input);
  await expectVisibleSurface(remove);
  const restingBackground = await input.evaluate((element) => getComputedStyle(element).backgroundColor);
  await input.focus();
  const focusedShadow = await input.evaluate((element) => getComputedStyle(element).boxShadow);
  expect(focusedShadow).not.toMatch(/[1-9]\d*px/);
  expect(await input.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe(restingBackground);
});

test("IconBtn 的默认图标随按钮尺寸缩放", async ({ page }) => {
  await page.goto("/components/base/icon-btn");
  const example = page.locator("[data-preview-theme=dark] [data-scenario=sizes]");
  for (const [size, height] of [
    ["icon-xs", "12px"],
    ["icon-sm", "14px"],
    ["icon", "16px"],
    ["icon-lg", "20px"],
  ] as const) {
    const icon = example.getByRole("button", { name: `${size} 信息`, exact: true }).locator("[data-slot=icon]");
    await expect(icon).toHaveCSS("height", height);
  }
});

test("ChoiceGroup 的边框与选择模式独立", async ({ page }) => {
  await page.goto("/components/fields/choice-group");
  const single = page.locator("[data-preview-theme=dark] [data-scenario=single-framed] [data-slot=choice-group]");
  await expect(single).toHaveCSS("padding-top", "6px");
  await expect(single.locator("[data-slot=icon]")).toHaveCount(0);
  const multiple = page.locator("[data-preview-theme=dark] [data-scenario=multiple] [data-slot=choice-group]");
  await expect(multiple).toHaveCSS("padding-top", "6px");
  await expect(multiple.locator("[data-slot=icon]")).toHaveCount(1);
});

test("Switch 在两种预览主题均有可见轨道和明确位移", async ({ page }) => {
  await page.goto("/components/primitives/switch");
  for (const theme of ["Dark", "Light"]) {
    await page
      .locator(".component-reference-preview-controls")
      .getByRole("button", { name: theme, exact: true })
      .click();
    const example = page.locator(`[data-preview-theme=${theme.toLowerCase()}] [data-scenario=states]`);
    const switches = example.locator("[data-slot=switch]");
    const off = switches.nth(0);
    const on = switches.nth(1);
    await expectVisibleSurface(off);
    await expectVisibleSurface(on);
    const offBackground = await off.evaluate((element) => getComputedStyle(element).backgroundColor);
    const onBackground = await on.evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(offBackground).not.toBe(onBackground);
    const offTranslate = await off
      .locator("[data-slot=switch-thumb]")
      .evaluate((element) => getComputedStyle(element).translate);
    const onTranslate = await on
      .locator("[data-slot=switch-thumb]")
      .evaluate((element) => getComputedStyle(element).translate);
    expect(offTranslate).not.toBe(onTranslate);
  }
});

test("Switch 自定义 Thumb 图标在选中前后均居中", async ({ page }) => {
  await page.goto("/components/primitives/switch");
  const example = page.locator("[data-preview-theme=dark] [data-scenario=sizes]");
  const control = example.getByRole("switch", { name: "自定义 Thumb 图标", exact: true });
  const thumb = control.locator("[data-slot=switch-thumb]");
  const icon = thumb.locator("svg");

  const expectCentered = async () => {
    const [thumbBox, iconBox] = await Promise.all([thumb.boundingBox(), icon.boundingBox()]);
    expect(thumbBox).not.toBeNull();
    expect(iconBox).not.toBeNull();
    expect(iconBox!.x + iconBox!.width / 2).toBeCloseTo(thumbBox!.x + thumbBox!.width / 2, 1);
    expect(iconBox!.y + iconBox!.height / 2).toBeCloseTo(thumbBox!.y + thumbBox!.height / 2, 1);
  };

  await expectCentered();
  await control.click();
  await expectCentered();
});

test("Stepper 内部字体统一为紧凑排版", async ({ page }) => {
  await page.goto("/components/actions/stepper");
  const example = page.locator("[data-preview-theme=dark] [data-scenario=states]");
  await expect(example.locator("[data-step=prepare] h2")).toHaveCSS("font-size", "12px");
  await expect(example.getByText("准备输入", { exact: true })).toHaveCSS("font-size", "12px");
  await expect(example.getByText("01", { exact: true })).toHaveCSS("font-size", "12px");
  await expect(example.getByText("completed：可返回", { exact: true })).toHaveCSS("font-size", "12px");
  await expect(example.getByText("当前", { exact: true })).toHaveCSS("font-size", "12px");
});

test("EntitySelect 触发器和搜索框保留输入表面", async ({ page }) => {
  await page.goto("/components/fields/entity-select");
  const example = page.locator("[data-preview-theme=dark] [data-scenario=search-empty]");
  const trigger = example.getByRole("button", { name: "可搜索实体", exact: true });
  await expect(trigger).toHaveCSS("border-top-width", "1px");
  await expect(trigger).toHaveCSS("padding-left", "10px");
  await expectVisibleSurface(trigger);
  await trigger.click();
  const search = page.getByRole("textbox", { name: "搜索本地实体", exact: true });
  await expect(search).toHaveCSS("padding-left", "10px");
  await expect(search).toHaveCSS("border-top-width", "1px");
});

test("TagsInput 使用一致的输入表面并暴露稳定 slot", async ({ page }) => {
  await page.goto("/components/primitives/tags-input");
  const example = page.locator("[data-preview-theme=dark] [data-scenario=composition]");
  const root = example.locator("[data-slot=tags-input]");
  await expect(root).toHaveCSS("border-top-width", "1px");
  await expect(root).toHaveCSS("padding-top", "6px");
  await expectVisibleSurface(root);
  await expect(example.locator("[data-slot=tags-input-input]")).toHaveCSS("padding-left", "6px");
  await expect(example.locator("[data-slot=tags-input-item-delete]").first()).toBeVisible();
});
