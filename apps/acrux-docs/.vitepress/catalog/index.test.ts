import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { componentCatalog, componentKey } from ".";
import { acruxUiReleaseLine } from "./version";

const uiSource = fileURLToPath(new URL("../../../../packages/acrux-ui/src", import.meta.url));
const groups = ["base", "display", "fields", "page", "actions"] as const;

const kebabCase = (name: string) =>
  name
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();

const componentIds: Record<string, string> = { PubKeyClient: "pubkey-client" };
const exportedComponentKey = (group: string, name: string) => `${group}/${componentIds[name] ?? kebabCase(name)}`;

const exportedNames = (source: string) => {
  const names = new Set<string>();
  for (const match of source.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const part of match[1]?.split(",") ?? []) {
      const cleaned = part.trim();
      if (!cleaned || cleaned.startsWith("type ")) continue;
      const name = /(?:^|\s)as\s+(\w+)$/.exec(cleaned)?.[1] ?? cleaned.split(/\s+/)[0];
      if (name) names.add(name);
    }
  }
  return names;
};

const helperOwners: Record<string, string> = {
  createAsyncLoaderRetry: "display/async-view",
  defineAsyncView: "display/async-view",
  registerCodeLanguage: "display/code-block",
  useConfirmPopover: "actions/confirm-popover",
  useFormModel: "actions/form-model",
  createStepperState: "actions/stepper",
  createPowerShellSignCommand: "auth/pubkey-client",
  createPubKeySignCommand: "auth/pubkey-client",
  detectPreferredShell: "auth/pubkey-client",
  formatPubKeyLongKeyId: "auth/pubkey-client",
  normalizeFingerprint: "auth/pubkey-client",
  powershellEscape: "auth/pubkey-client",
  shellEscape: "auth/pubkey-client",
};

describe("component catalog", () => {
  it("tracks the current acrux-ui release line", () => {
    const manifest = JSON.parse(readFileSync(`${uiSource}/../package.json`, "utf8")) as { version: string };
    expect(acruxUiReleaseLine).toBe(`${manifest.version.split(".").slice(0, 2).join(".")}.x`);
  });

  it("does not contain duplicate or unroutable keys", () => {
    const keys = componentCatalog.map((entry) => componentKey(entry.group, entry.id));
    expect(new Set(keys).size).toBe(keys.length);
    for (const entry of componentCatalog) {
      expect(entry.id).toMatch(/^[a-z0-9-]+$/);
      expect(entry.title).not.toHaveLength(0);
      expect(entry.summary).not.toHaveLength(0);
    }
  });

  it("maps every primitive to one of five application sidebar groups without changing its technical group", () => {
    const primitives = componentCatalog.filter((entry) => entry.group === "primitives");
    expect(primitives.length).toBeGreaterThan(0);
    for (const entry of primitives) {
      expect(groups).toContain(entry.relatedGroup);
    }
    expect(new Set(primitives.map((entry) => entry.relatedGroup))).toEqual(new Set(groups));
    for (const entry of componentCatalog.filter((item) => item.group !== "primitives")) {
      expect(entry.relatedGroup).toBeUndefined();
    }
  });

  it("covers every component exported from the five public group barrels", () => {
    const documented = new Set(componentCatalog.map((entry) => componentKey(entry.group, entry.id)));
    const expected = new Set<string>();

    for (const group of groups) {
      const source = readFileSync(`${uiSource}/components/acrux-ui/${group}/index.ts`, "utf8");
      for (const name of exportedNames(source)) {
        if (/^[A-Z]/.test(name)) expected.add(exportedComponentKey(group, name));
        else if (!name.includes("Options") && !name.includes("Loader") && !name.includes("Props")) {
          expect(helperOwners[name], `${group} 的公共辅助导出 ${name} 必须归属参考页`).toBeDefined();
        }
      }
    }

    for (const key of expected) expect(documented.has(key), `缺少组件参考 ${key}`).toBe(true);
    for (const entry of componentCatalog) {
      if (entry.group !== "primitives" && entry.group !== "auth") {
        expect(
          expected.has(componentKey(entry.group, entry.id)) ||
            Object.values(helperOwners).includes(componentKey(entry.group, entry.id)),
          `参考页没有公共导出来源 ${componentKey(entry.group, entry.id)}`,
        ).toBe(true);
      }
    }
  });

  it("covers every component and shell helper exported from the independent auth barrel", () => {
    const documented = new Set(componentCatalog.map((entry) => componentKey(entry.group, entry.id)));
    const expected = new Set<string>();
    const source = readFileSync(`${uiSource}/components/acrux-ui/auth/index.ts`, "utf8");

    for (const name of exportedNames(source)) {
      if (/^[A-Z]/.test(name)) expected.add(exportedComponentKey("auth", name));
      else if (!name.includes("Options") && !name.includes("Loader") && !name.includes("Props")) {
        expect(helperOwners[name], `auth 的公共辅助导出 ${name} 必须归属参考页`).toBe("auth/pubkey-client");
      }
    }

    for (const key of expected) expect(documented.has(key), `缺少组件参考 ${key}`).toBe(true);
    for (const entry of componentCatalog.filter((item) => item.group === "auth")) {
      expect(
        expected.has(componentKey(entry.group, entry.id)) ||
          Object.values(helperOwners).includes(componentKey(entry.group, entry.id)),
        `参考页没有公共导出来源 ${componentKey(entry.group, entry.id)}`,
      ).toBe(true);
    }
  });

  it("covers every public primitive family", () => {
    const expected = readdirSync(`${uiSource}/components/ui`, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `primitives/${entry.name}`);
    const documented = componentCatalog
      .filter((entry) => entry.group === "primitives")
      .map((entry) => componentKey(entry.group, entry.id));
    expect(documented.sort()).toEqual(expected.sort());
  });
});
