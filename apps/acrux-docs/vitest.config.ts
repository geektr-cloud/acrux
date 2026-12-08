import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [".vitepress/catalog/**/*.test.ts"],
    environment: "node",
  },
});
