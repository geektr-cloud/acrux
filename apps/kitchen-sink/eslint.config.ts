import { acruxEslintConfig } from "@acrux/eslint-config";

export default acruxEslintConfig({
  ignores: ["server/generated/**", "src/assets/main.css"],
});
