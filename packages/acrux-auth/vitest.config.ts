import { defineConfig } from "vitest/config";

// 只测试不依赖 Vue / Worker runtime 的服务端纯逻辑。
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
