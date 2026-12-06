import { describe, expect, it } from "vitest";
import { highlightCode } from "./code-highlight";
import { registerCodeLanguage } from "./code-languages";

const sourceText = (lines: Awaited<ReturnType<typeof highlightCode>>) =>
  lines?.map((line) => line.map((token) => token.content).join("")).join("\n");

describe("CodeBlock highlighting", () => {
  it.each([
    ["bash", 'if true; then echo "$HOME"; fi'],
    ["json", '{"enabled":true}'],
    ["yaml", "enabled: true"],
    ["markdown", "# Title\n\nA **compact** document."],
  ])("tokenizes %s without changing the source text", async (language, code) => {
    const lines = await highlightCode(code, language);

    expect(lines).not.toBeNull();
    expect(sourceText(lines)).toBe(code);
    expect(lines?.flat().some((token) => token.htmlStyle?.["--shiki-light"])).toBe(true);
    expect(lines?.flat().some((token) => token.htmlStyle?.["--shiki-dark"])).toBe(true);
  });

  it.each([
    ["sh", 'echo "<script>alert(1)</script>"'],
    ["yml", "enabled: true"],
    ["md", "# Title"],
  ])("supports the %s alias and preserves hostile text as token content", async (language, code) => {
    const lines = await highlightCode(code, language);

    expect(sourceText(lines)).toBe(code);
  });

  it("falls back to plain text for an unregistered language", async () => {
    await expect(highlightCode("plain text", "unknown")).resolves.toBeNull();
  });

  it("lets consumers register a lazy language and aliases", async () => {
    registerCodeLanguage("python", () => import("shiki/langs/python.mjs"), ["py"]);
    const lines = await highlightCode('print("ok")', "py");

    expect(sourceText(lines)).toBe('print("ok")');
  });

  it("rejects conflicting language names and aliases", () => {
    expect(() => registerCodeLanguage("JSON", () => import("shiki/langs/json.mjs"))).toThrow("already registered");
    expect(() => registerCodeLanguage("other", () => import("shiki/langs/json.mjs"), ["md"])).toThrow(
      "already registered",
    );
  });
});
