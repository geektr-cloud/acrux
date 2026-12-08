import { componentManifest } from "../../.vitepress/catalog/manifest";

export default {
  watch: ["../../.vitepress/catalog/entries/**/*.ts", "../../.vitepress/catalog/entries/**/*.vue"],
  paths() {
    return componentManifest.map((entry) => ({
      params: { group: entry.group, component: entry.id, title: entry.title },
    }));
  },
};
