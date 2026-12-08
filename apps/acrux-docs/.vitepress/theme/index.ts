import { defineComponent, h } from "vue";
import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import { createVfm } from "vue-final-modal";
import { createMemoryHistory, createRouter } from "vue-router";
import { registerCodeLanguage } from "@geektr.cloud/acrux-ui/display";
import "vue-final-modal/style.css";
import ComponentReference from "./ComponentReference.vue";
import Layout from "./Layout.vue";
import "./custom.css";

registerCodeLanguage("vue", () => import("shiki/langs/vue.mjs"));

const DemoRoute = defineComponent({
  name: "DemoRoute",
  setup: () => () => h("span", { hidden: true }),
});

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.use(
      createRouter({
        history: createMemoryHistory(),
        routes: [{ path: "/:pathMatch(.*)*", component: DemoRoute }],
      }),
    );
    app.use(createVfm());
    app.component("ComponentReference", ComponentReference);
  },
} satisfies Theme;
