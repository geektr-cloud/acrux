# @geektr.cloud/acrux-eslint-config

Acrux 共享的 ESLint flat config 与 Prettier 配置。

```sh
pnpm add -D @geektr.cloud/acrux-eslint-config eslint
```

```js
// eslint.config.js
import acruxEslintConfig from "@geektr.cloud/acrux-eslint-config";

export default acruxEslintConfig();
```

```json
{
  "prettier": "@geektr.cloud/acrux-eslint-config/prettier"
}
```

源码与规则见[仓库](https://github.com/geektr-cloud/acrux/tree/main/packages/eslint-config)。
