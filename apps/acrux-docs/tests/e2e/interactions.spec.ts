import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

const scenario = (page: Page, theme: "dark" | "light", id: string) =>
  page.locator(`[data-preview-theme=${theme}] [data-scenario=${id}]`);

const selectPreviewTheme = async (page: Page, theme: "Dark" | "Light") => {
  const toggle = page
    .locator(".component-reference-preview-controls")
    .getByRole("button", { name: theme, exact: true });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
};

const useRootTheme = async (page: Page, theme: "dark" | "light") => {
  await page.evaluate((nextTheme) => {
    document.documentElement.classList.remove("dark", "light");
    document.documentElement.classList.add(nextTheme);
  }, theme);
};

test("Select 清除、键盘焦点与选项更新", async ({ page }) => {
  await page.goto("/components/fields/select");
  const example = scenario(page, "dark", "clearable");
  const trigger = example.getByRole("combobox");
  await example.getByRole("button", { name: "清除框架选择" }).click();
  await expect(example.locator("output")).toHaveText("model=null");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole("option", { name: "Vite", exact: true }).click();
  await expect(example.locator("output")).toHaveText("model=vite");
});

test("light Select portal 使用真实浅色根主题", async ({ page }) => {
  await page.goto("/components/fields/select");
  await selectPreviewTheme(page, "Light");
  await useRootTheme(page, "light");
  const example = scenario(page, "light", "selected");
  await example.getByRole("combobox").click();
  const content = page.locator("[data-slot=select-content]");
  await expect(content).toBeVisible();
  await expect(content).toHaveCSS("color-scheme", "light only");
  await page.keyboard.press("Escape");
  await expect(content).toBeHidden();
  await expect(example.getByRole("combobox")).toBeFocused();
});

test("Select light 打开态截图 @visual", async ({ page }) => {
  await page.goto("/components/fields/select");
  await selectPreviewTheme(page, "Light");
  await useRootTheme(page, "light");
  await scenario(page, "light", "selected").getByRole("combobox").click();
  const content = page.locator("[data-slot=select-content]");
  await expect(content).toBeVisible();
  await expect(content).toHaveScreenshot("fields-select-light-open.png", { animations: "disabled" });
});

test("Popover 打开、Escape 与焦点恢复", async ({ page }) => {
  await page.goto("/components/primitives/popover");
  const example = scenario(page, "dark", "composition");
  const trigger = example.getByRole("button", { name: "查看发布说明" });
  await trigger.click();
  await expect(page.getByText("固定版本说明", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("固定版本说明", { exact: true })).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("CodeBlock 标题区域可展开且复制不会误触折叠", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => {} },
    });
  });
  await page.goto("/components/display/code-block");
  const example = scenario(page, "dark", "collapsible");
  await example.getByText("默认折叠", { exact: true }).click();
  const toggle = example.locator("[data-slot=code-block-toggle]").first();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(example.locator("pre").first()).toBeVisible();
  await example.getByRole("button", { name: "复制 默认折叠", exact: true }).click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(example.locator("pre").first()).toBeVisible();
});

test("AsyncView 失败后仅重跑 loader", async ({ page }) => {
  await page.goto("/components/display/async-view");
  const example = scenario(page, "dark", "retry");
  await example.getByRole("button", { name: "重新执行 loader" }).click();
  await expect(example.getByText("动态视图已加载", { exact: true })).toBeVisible();
});

test("useFormModel 宽度、加载、失败重试与关闭回调", async ({ page }) => {
  await page.goto("/components/actions/form-model");
  const loadingExample = scenario(page, "dark", "loading");
  await loadingExample.getByRole("button", { name: "打开永不 settle 的表单" }).click();
  const loadingDialog = page.getByRole("dialog");
  await expect(loadingDialog.getByRole("status")).toContainText("本地异步表单加载中");
  await expect(loadingDialog.locator("[data-slot=spinner]")).toBeVisible();
  await page.keyboard.press("Escape");

  const retryExample = scenario(page, "dark", "error-retry");
  await retryExample.getByRole("button", { name: "打开首次失败的表单" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("[data-slot=async-error]")).toBeVisible();
  await expect(dialog.locator("[data-slot=alert]")).toHaveCount(0);
  await dialog.getByRole("button", { name: "重新加载表单" }).click();
  await expect(dialog.getByLabel("名称", { exact: true })).toBeVisible();
  const [cardBox, formBox] = await Promise.all([
    dialog.locator("[data-slot=card]").boundingBox(),
    dialog.locator("form").boundingBox(),
  ]);
  expect(cardBox).not.toBeNull();
  expect(formBox).not.toBeNull();
  expect(cardBox!.width).toBeLessThanOrEqual(448);
  expect(cardBox!.width - formBox!.width).toBeLessThanOrEqual(40);
  await dialog.getByRole("button", { name: "取消" }).click();
  await expect(dialog).toBeHidden();

  const closeExample = scenario(page, "dark", "close");
  await closeExample.getByRole("button", { name: "打开并测试 close" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "取消" }).click();
  await expect(closeExample.getByRole("status")).toContainText("onClosed 已执行");
});

test("useFormModel 打开态布局 @visual", async ({ page }) => {
  await page.goto("/components/actions/form-model");
  await scenario(page, "dark", "loading").getByRole("button", { name: "打开永不 settle 的表单" }).click();
  let dialog = page.getByRole("dialog");
  await expect(dialog.locator("[data-slot=spinner]")).toBeVisible();
  await expect(dialog).toHaveScreenshot("form-model-loading.png", { animations: "disabled" });
  await page.keyboard.press("Escape");

  await scenario(page, "dark", "error-retry").getByRole("button", { name: "打开首次失败的表单" }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog.locator("[data-slot=async-error]")).toBeVisible();
  await expect(dialog).toHaveScreenshot("form-model-error.png", { animations: "disabled" });
  await dialog.getByRole("button", { name: "重新加载表单" }).click();
  await expect(dialog.getByLabel("名称", { exact: true })).toBeVisible();
  await expect(dialog).toHaveScreenshot("form-model-editor.png", { animations: "disabled" });
});

test("MultiLineInput 输入与删除按钮形成等高共享边界行", async ({ page }) => {
  await page.goto("/components/fields/multi-line-input");
  const example = scenario(page, "dark", "multiple");
  const input = example.getByRole("textbox", { name: "第 1 行", exact: true });
  const remove = example.getByRole("button", { name: "删除第 1 行", exact: true });
  const [inputBox, removeBox] = await Promise.all([input.boundingBox(), remove.boundingBox()]);
  expect(inputBox).not.toBeNull();
  expect(removeBox).not.toBeNull();
  expect(inputBox!.height).toBe(32);
  expect(removeBox!.height).toBe(32);
  expect(removeBox!.x).toBeCloseTo(inputBox!.x + inputBox!.width - 1, 0);
});

test("TextArea 支持纯文本、内置 JSON 和自定义 codec", async ({ page }) => {
  await page.goto("/components/fields/text-area");

  const plain = scenario(page, "dark", "plain");
  const plainInput = plain.getByRole("textbox", { name: "纯文本内容", exact: true });
  await expect(plainInput).toHaveValue("这是一段普通文本");
  await plainInput.fill("直接写回纯文本");
  await expect(plain.locator("output")).toHaveText("invalid=false；model=直接写回纯文本");

  const json = scenario(page, "dark", "json");
  const jsonInput = json.getByRole("textbox", { name: "JSON 配置", exact: true });
  await jsonInput.fill("{");
  await expect(json.locator("output")).toHaveText('invalid=true；model={"enabled":true,"retries":2}');
  await expect(json.getByRole("alert")).toHaveText("JSON 格式无效");
  await json.getByRole("button", { name: "载入外部 JSON" }).click();
  await expect(jsonInput).toHaveValue('{\n  "enabled": false,\n  "retries": 3,\n  "regions": [\n    "local-a"\n  ]\n}');
  await expect(json.getByRole("alert")).toHaveCount(0);

  const valid = scenario(page, "dark", "valid");
  const input = valid.getByRole("textbox", { name: "逗号分隔的数字", exact: true });
  await input.fill("4,5");
  await expect(input).toHaveValue("4,5");
  await expect(valid.locator("output")).toHaveText("invalid=false；model=[4,5]");
  await valid.getByRole("button", { name: "父级发送等值 clone" }).click();
  await expect(input).toHaveValue("4,5");

  const invalid = scenario(page, "dark", "invalid");
  await expect(invalid.getByRole("textbox")).toHaveValue("4, bad");
  await expect(invalid.locator("output")).toHaveText("invalid=true；model=[1,2,3]");
  await expect(invalid.getByRole("alert")).toHaveText("数字列表包含无法解析的内容");

  const external = scenario(page, "dark", "external-update");
  await expect(external.getByRole("textbox")).toHaveValue("1, bad");
  await external.getByRole("button", { name: "载入外部数字列表" }).click();
  await expect(external.getByRole("textbox")).toHaveValue("7, 8, 9");
  await expect(external.locator("output")).toHaveText("invalid=false；model=[7,8,9]");
  await expect(external.getByRole("alert")).toHaveCount(0);
});

test("RemovalBtn 确认层默认使用红色垃圾桶", async ({ page }) => {
  await page.goto("/components/actions/removal-btn");
  const example = scenario(page, "dark", "open");
  await example.getByRole("button", { name: "打开删除确认", exact: true }).click();
  const confirm = page.locator("[data-slot=confirm-popover]").getByRole("button", { name: "确认删除", exact: true });
  await expect(confirm).toHaveClass(/text-destructive/);
  await expect(confirm.locator("[data-slot=icon]")).toHaveClass(/lucide-trash-2/);

  await page.goto("/components/actions/confirm-popover");
  const generic = page
    .locator("[data-slot=confirm-popover]")
    .filter({ hasText: "这个确认层初始为打开。" })
    .getByRole("button", { name: "确认删除", exact: true });
  await expect(generic).toHaveClass(/bg-secondary/);
  await expect(generic.locator("[data-slot=icon]")).toHaveClass(/lucide-check/);

  await page.goto("/components/actions/removal-btn");
  const buttonExample = scenario(page, "dark", "buttons");
  await buttonExample.getByRole("button", { name: "用文字按钮确认", exact: true }).click();
  const buttonPopover = page.locator("[data-slot=confirm-popover]");
  const textConfirm = buttonPopover.getByRole("button", { name: "确认删除", exact: true });
  await expect(textConfirm).toBeVisible();
  await expect(textConfirm.locator("svg")).toHaveCount(0);
  await expect(buttonPopover.getByRole("button", { name: "取消", exact: true })).toHaveClass(/border-border/);
});

test("Stepper 解锁后返回不会降低 furthest", async ({ page }) => {
  await page.goto("/components/actions/stepper");
  const example = scenario(page, "dark", "workflow");
  await example.getByRole("button", { name: "slot continue" }).click();
  await expect(example.getByRole("status")).toContainText("current=confirm，furthest=confirm");
  await example.getByRole("button").filter({ hasText: "第一步：准备" }).click();
  await expect(example.getByRole("status")).toContainText("current=prepare，furthest=confirm");
});

test("FormShell 校验失败聚焦首个无效字段", async ({ page }) => {
  await page.goto("/components/actions/form-shell");
  const example = scenario(page, "dark", "validation");
  const input = example.getByLabel("标题", { exact: true });
  await example.getByRole("button", { name: "保存" }).click();
  await expect(input).toBeFocused();
  await expect(example.getByText("标题不能为空", { exact: true })).toBeVisible();
});

test("CopyBtn 成功与拒绝反馈", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => {} },
    });
  });
  await page.goto("/components/base/copy-btn");
  const example = scenario(page, "dark", "feedback");
  await example.getByRole("button", { name: "复制真实文本" }).click();
  await expect(example.getByText("真实文本已复制", { exact: true })).toBeVisible();
  await example.getByRole("button", { name: "模拟复制失败" }).click();
  await expect(example.getByText("本地模拟：剪贴板被拒绝", { exact: true })).toBeVisible();
});

test("DownloadBtn 创建预期文件名与内容", async ({ page }) => {
  await page.goto("/components/base/download-btn");
  const pendingDownload = page.waitForEvent("download");
  await scenario(page, "dark", "modes").getByRole("button", { name: "下载本地文本" }).click();
  const download = await pendingDownload;
  expect(download.suggestedFilename()).toBe("note.txt");
  const path = await download.path();
  expect(path).not.toBeNull();
  expect(await readFile(path!, "utf8")).toBe("Acrux 本地文本");
});
