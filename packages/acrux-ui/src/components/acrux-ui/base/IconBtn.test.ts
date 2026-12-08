import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { Info } from "@lucide/vue";
import { describe, expect, it } from "vitest";
import type { ButtonVariants } from "../../ui/button";
import IconBtn from "./IconBtn.vue";

const renderIconButton = (size: NonNullable<ButtonVariants["size"]>) =>
  renderToString(
    createSSRApp({
      render: () => h(IconBtn, { icon: Info, size, "aria-label": `${size} 信息` }),
    }),
  );

describe("IconBtn", () => {
  it.each([
    ["icon-xs", "size-3"],
    ["icon-sm", "size-3.5"],
    ["icon", "size-4"],
    ["icon-lg", "size-5"],
  ] as const)("scales the default icon with %s", async (size, iconClass) => {
    const html = await renderIconButton(size);

    expect(html).toContain(`data-slot="icon"`);
    expect(html).toContain(iconClass);
    expect(html).toContain(`aria-label="${size} 信息"`);
  });
});
