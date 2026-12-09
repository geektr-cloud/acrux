import type { Environment } from "vitest/runtime";

/** Keep Node globals while compiling Vue SFCs for the custom client renderer. */
const environment: Environment = {
  name: "client-node",
  viteEnvironment: "client",
  setup() {
    return {
      teardown() {},
    };
  },
};

export default environment;
