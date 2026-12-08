import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import ChoiceGroup from "./ChoiceGroup.vue";
import ChoiceItem from "./ChoiceItem.vue";

const renderChoices = (props: Record<string, unknown> = {}) =>
  renderToString(
    createSSRApp({
      render: () =>
        h(ChoiceGroup, { name: "demo", modelValue: "a", ...props }, () => [
          h(ChoiceItem, { value: "a", label: "第一项", description: "说明" }),
          h(ChoiceItem, { value: "b", label: "第二项" }),
        ]),
    }),
  );

describe("ChoiceGroup", () => {
  it("uses explicit labels, native radios and no multi-select check icon", async () => {
    const html = await renderChoices({ "aria-labelledby": "choices-title" });

    expect(html).toContain('data-slot="choice-group"');
    expect(html).toContain('aria-labelledby="choices-title"');
    expect(html).toContain('type="radio"');
    expect(html).toContain('name="demo"');
    expect(html).toContain('data-selected="true"');
    expect(html).not.toContain("invisible");
    expect(html.match(/data-slot="icon"/g)).toBeNull();
    expect(html.match(/<label[^>]+for="([^"]+)"/)).toBeTruthy();
    expect(html).toContain("第一项");
    expect(html).toContain("· 说明");
  });

  it("switches to native checkboxes for multiple selection", async () => {
    const html = await renderChoices({ multiple: true, modelValue: ["a"] });

    expect(html).toContain('data-multiple="true"');
    expect(html).toContain('type="checkbox"');
    expect(html).not.toContain('type="radio"');
    expect(html.match(/data-slot="icon"/g)).toHaveLength(1);
  });

  it("opts into a compact frame independently of selection mode", async () => {
    const html = await renderChoices({ framed: true });

    expect(html).toContain('data-framed="true"');
    expect(html).toContain("p-1.5");
    expect(html).not.toContain(" p-2");
  });

  it("disables every native input when the group is disabled", async () => {
    const html = await renderChoices({ disabled: true });
    const inputs = html.match(/<input[^>]+>/g) ?? [];

    expect(inputs).toHaveLength(2);
    for (const input of inputs) expect(input).toContain("disabled");
  });
});
