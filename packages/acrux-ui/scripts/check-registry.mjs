import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const manifest = JSON.parse(readFileSync(resolve(root, "registries/acrux-ui.json"), "utf8"));
const uiPackage = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const protocolPackages = {
  "@geektr.cloud/acrux-core": JSON.parse(readFileSync(resolve(root, "../acrux/package.json"), "utf8")),
  "@geektr.cloud/acrux-auth": JSON.parse(readFileSync(resolve(root, "../acrux-auth/package.json"), "utf8")),
};
const dependencyRanges = new Map();

for (const item of manifest.items) {
  assert.equal(item.meta?.acruxVersion, uiPackage.version, `${item.name}: meta.acruxVersion 与 UI 版本不一致`);

  for (const file of item.files ?? []) {
    assert.ok(existsSync(resolve(root, file.path)), `${item.name}: 缺少 ${file.path}`);
  }

  for (const dependency of item.dependencies ?? []) {
    if (!dependency.startsWith("@geektr.cloud/")) continue;
    const separator = dependency.lastIndexOf("@");
    const name = dependency.slice(0, separator);
    const range = dependency.slice(separator + 1);
    const protocolPackage = protocolPackages[name];
    assert.ok(protocolPackage, `${item.name}: 未登记非 UI 依赖 ${name}`);
    assert.equal(range, `^${protocolPackage.version}`, `${item.name}: ${name} 必须使用统一 minor range`);
    assert.ok(!range.startsWith("workspace:") && !range.startsWith("file:"), `${item.name}: 禁止本地依赖`);

    const previous = dependencyRanges.get(name);
    assert.ok(!previous || previous === dependency, `${name}: 不同 item 使用了不同版本范围`);
    dependencyRanges.set(name, dependency);
  }
}

console.log(`Registry 校验通过：${manifest.items.length} 个 item，acruxVersion=${uiPackage.version}`);
