import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import { createStepperState, Stepper } from "./index";
import type { StepperItem, StepperSlotProps, StepperState } from "./index";
import { continueStepperStep, openStepperStep } from "./stepper";

const flowItems = (commandAvailable = true): StepperItem[] => [
  { id: "prepare", title: "准备签名", summary: "选择公钥" },
  { id: "sign", title: "在本地签名", summary: "命令已就绪", disabled: !commandAvailable },
  { id: "submit", title: "提交签名", summary: "粘贴签名", disabled: !commandAvailable },
];

describe("Stepper state", () => {
  it("starts at the caller-provided step with no later steps unlocked", () => {
    expect(createStepperState("prepare")).toEqual({ current: "prepare", furthest: "prepare" });
    expect(createStepperState("sign")).toEqual({ current: "sign", furthest: "sign" });
  });

  it("continues one step at a time only while current and next items are enabled", () => {
    const prepare = createStepperState("prepare");
    const sign = createStepperState("sign");

    expect(continueStepperStep(prepare, flowItems(false))).toBe(prepare);
    expect(continueStepperStep(sign, flowItems(false))).toBe(sign);
    expect(continueStepperStep(prepare, flowItems())).toEqual({ current: "sign", furthest: "sign" });
    expect(continueStepperStep(sign, flowItems())).toEqual({ current: "submit", furthest: "submit" });
  });

  it("does not skip locked future steps or open disabled items", () => {
    const sign = createStepperState("sign");

    expect(openStepperStep(sign, "sign", flowItems(false))).toBe(sign);
    expect(openStepperStep(sign, "submit", flowItems())).toBe(sign);
    expect(openStepperStep(sign, "prepare", flowItems(false))).toEqual({ current: "prepare", furthest: "sign" });

    const submitted = continueStepperStep(sign, flowItems());
    expect(openStepperStep(submitted, "sign", flowItems(false))).toBe(submitted);
  });

  it("allows unlocked steps to be revisited without reducing furthest progress", () => {
    const submitted = continueStepperStep(createStepperState("sign"), flowItems());
    const prepare = openStepperStep(submitted, "prepare", flowItems());
    const sign = openStepperStep(prepare, "sign", flowItems());
    const submit = openStepperStep(sign, "submit", flowItems());

    expect(prepare).toEqual({ current: "prepare", furthest: "submit" });
    expect(sign).toEqual({ current: "sign", furthest: "submit" });
    expect(submit).toEqual({ current: "submit", furthest: "submit" });
  });

  it("rebuilding after input changes revokes later access", () => {
    const submitted = continueStepperStep(createStepperState("sign"), flowItems());
    expect(submitted.current).toBe("submit");

    expect(createStepperState("sign")).toEqual({ current: "sign", furthest: "sign" });
    expect(createStepperState("prepare")).toEqual({ current: "prepare", furthest: "prepare" });
  });
});

const renderStepper = (state: StepperState, items = flowItems()) =>
  renderToString(
    createSSRApp({
      render: () =>
        h(
          Stepper,
          { modelValue: state, items, class: "custom-stepper", "data-test": "stepper" },
          {
            default: ({ item }: StepperSlotProps) =>
              h("div", { "data-test": "step-content", "data-content": item.id }, `内容 ${item.id}`),
          },
        ),
    }),
  );

describe("Stepper", () => {
  it("renders accordion headings, states, summaries and one scoped panel through the actions barrel", async () => {
    const html = await renderStepper(createStepperState("sign"));

    expect(html).toContain("custom-stepper");
    expect(html).toContain('data-test="stepper"');
    expect(html.match(/<h2/g)).toHaveLength(3);
    expect(html.match(/<h2[^>]*tabindex="-1"/g)).toHaveLength(3);
    expect(html.match(/<button/g)).toHaveLength(3);
    expect(html.match(/type="button"/g)).toHaveLength(3);
    expect(html.match(/aria-controls=/g)).toHaveLength(3);
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html.match(/data-slot="stepper-panel"/g)).toHaveLength(1);
    expect(html.match(/<button[^>]*\sdisabled(?:\s|>)/g)).toHaveLength(1);
    expect(html).toContain('data-step="prepare" data-state="completed"');
    expect(html).toContain('data-step="sign" data-state="current"');
    expect(html).toContain('data-step="submit" data-state="upcoming"');
    expect(html).toContain("选择公钥");
    expect(html).toContain("粘贴签名");
    expect(html).not.toContain("命令已就绪");
    expect(html).toContain('data-content="sign"');
    expect(html).toContain("内容 sign");
    expect(html).not.toContain("内容 prepare");
    expect(html).not.toContain("内容 submit");
  });

  it("marks unlocked noncurrent items as available", async () => {
    const html = await renderStepper({ current: "prepare", furthest: "sign" });

    expect(html).toContain('data-step="prepare" data-state="current"');
    expect(html).toContain('data-step="sign" data-state="available"');
    expect(html).toContain('data-step="submit" data-state="upcoming"');
    expect(html).toContain('data-content="prepare"');
  });

  it("keeps the current panel mounted while respecting caller-disabled items", async () => {
    const html = await renderStepper(createStepperState("sign"), flowItems(false));

    expect(html.match(/<button[^>]*\sdisabled(?:\s|>)/g)).toHaveLength(2);
    expect(html).toContain('data-step="sign" data-state="current"');
    expect(html).toContain('data-content="sign"');
    expect(html.match(/data-slot="stepper-panel"/g)).toHaveLength(1);
  });
});
