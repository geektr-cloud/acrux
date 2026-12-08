import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitepress";
import { applicationGroups, componentManifest, groupLabels } from "./catalog/manifest";

type VitePressPluginOption = NonNullable<NonNullable<Parameters<typeof defineConfig>[0]["vite"]>["plugins"]>[number];

// Tailwind 的 peer range 包含 Vite 5；仅跨 VitePress 5 / Vitest 8 的类型版本做局部适配。
const tailwindPlugin = tailwindcss() as unknown as VitePressPluginOption;
const vitepressDocLayer = {
  name: "acrux-vitepress-doc-layer",
  enforce: "pre",
  transform(code, id) {
    const styleRoot = "/vitepress/dist/client/theme-default/styles/";
    if (id.includes(`${styleRoot}base.css`) || id.includes(`${styleRoot}components/vp-doc.css`)) {
      return { code: `@layer vitepress {\n${code}\n}`, map: null };
    }
  },
} as const satisfies VitePressPluginOption;

// Registry 产物先于 VitePress 构建写入 public/，并作为同域静态 JSON 发布。
export default defineConfig({
  title: "Acrux",
  description: "Acrux 全栈范式、公共包、组件参考与 shadcn-vue registry",
  lang: "zh-CN",
  cleanUrls: true,
  appearance: "force-dark",
  head: [["meta", { name: "color-scheme", content: "dark" }]],
  transformPageData(pageData) {
    const title = pageData.params?.title;
    if (pageData.relativePath.startsWith("components/") && typeof title === "string") {
      pageData.title = `${title} · Acrux UI`;
      const group = pageData.params?.group;
      const component = pageData.params?.component;
      const descriptor = componentManifest.find((entry) => entry.group === group && entry.id === component);
      if (descriptor) pageData.description = descriptor.summary;
    }
  },

  vite: {
    plugins: [vitepressDocLayer, tailwindPlugin],
    resolve: {
      dedupe: ["vue", "vue-router", "vue-final-modal"],
    },
    ssr: {
      noExternal: ["@geektr.cloud/acrux-ui", "@geektr.cloud/acrux-core"],
    },
    server: {
      fs: {
        allow: ["../.."],
      },
    },
  },

  themeConfig: {
    nav: [
      { text: "指南", link: "/guide/" },
      { text: "组件", link: "/components/" },
      { text: "包", link: "/packages/core" },
      { text: "Registry", link: "/packages/registry" },
    ],

    sidebar: {
      "/guide/": [
        {
          text: "指南",
          items: [
            { text: "介绍", link: "/guide/" },
            { text: "快速开始", link: "/guide/getting-started" },
          ],
        },
      ],
      "/components/": [
        { text: "组件参考", items: [{ text: "总览与覆盖约定", link: "/components/" }] },
        ...applicationGroups.map((group) => ({
          text: groupLabels[group],
          collapsed: group !== "base",
          items: componentManifest
            .filter((entry) => entry.group === group || entry.relatedGroup === group)
            .map((entry) => ({ text: entry.title, link: `/components/${entry.group}/${entry.id}` })),
        })),
      ],
      "/packages/": [
        {
          text: "包",
          items: [
            { text: "@geektr.cloud/acrux-core", link: "/packages/core" },
            { text: "@geektr.cloud/acrux-server", link: "/packages/server" },
            { text: "@geektr.cloud/acrux-ui", link: "/packages/ui" },
            { text: "安装 Acrux UI", link: "/packages/registry" },
          ],
        },
      ],
    },

    socialLinks: [{ icon: "github", link: "https://github.com/geektr-cloud/acrux" }],
    search: { provider: "local" },
  },
});
