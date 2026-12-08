import { acruxEslintConfig } from "@geektr.cloud/acrux-eslint-config";

export default [
  ...acruxEslintConfig({
    ignores: [
      "**/*.md",
      ".vitepress/theme/custom.css",
      ".vitepress/cache/**",
      ".vitepress/dist/**",
      "public/r/**",
      "playwright-report/**",
      "test-results/**",
    ],
  }),
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: { globals: { process: "readonly" } },
  },
];
