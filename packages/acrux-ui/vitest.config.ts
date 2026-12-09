import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: "./src/testing/clientNodeEnvironment.ts",
    include: ["src/**/*.test.ts"],
  },
});
