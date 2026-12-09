import { describe, expect, it } from "vitest";
import {
  createPowerShellSignCommand,
  createPubKeySignCommand,
  detectPreferredShell,
  formatPubKeyLongKeyId,
  normalizeFingerprint,
  powershellEscape,
  shellEscape,
} from "./pubkeyCommand";

const FINGERPRINT = "ABCD1234EF567890ABCD1234EF567890ABCD1234";
const SUFFIX = `| gpg --local-user '${FINGERPRINT}' --detach-sign --armor`;

const commandFor = (message: string, fingerprint = FINGERPRINT): string =>
  createPubKeySignCommand({ message, fingerprint });

/** 命令中 ` | gpg ` 之前的部分，用于在真实 shell 里验证字节输出。 */
const producerOf = (message: string): string => {
  const command = commandFor(message);
  return command.slice(0, command.indexOf(" | gpg "));
};

interface ChildProcessModule {
  execFileSync: (file: string, args: string[]) => Uint8Array;
}

const CHILD_PROCESS_SPECIFIER = "node:child_process";

const loadChildProcess = async (): Promise<ChildProcessModule | null> => {
  try {
    return (await import(/* @vite-ignore */ CHILD_PROCESS_SPECIFIER)) as ChildProcessModule;
  } catch {
    return null;
  }
};

const shellAvailable = (child: ChildProcessModule, shell: string): boolean => {
  try {
    child.execFileSync(shell, ["-c", "true"]);
    return true;
  } catch {
    return false;
  }
};

describe("shellEscape", () => {
  it("wraps plain and empty values in single quotes", () => {
    expect(shellEscape("hello")).toBe("'hello'");
    expect(shellEscape("")).toBe("''");
  });

  it("closes and reopens quotes around embedded single quotes", () => {
    expect(shellEscape("it's")).toBe("'it'\\''s'");
    expect(shellEscape("''")).toBe("''\\'''\\'''");
  });

  it("keeps newlines literal inside quotes", () => {
    expect(shellEscape("a\nb")).toBe("'a\nb'");
  });

  it("neutralizes shell expansion characters", () => {
    const value = "$HOME `${id}` $(rm -rf /) * ? ; & | > <";
    expect(shellEscape(value)).toBe(`'${value}'`);
  });
});

describe("createPubKeySignCommand", () => {
  it("builds a single-line detach-sign pipeline for plain text", () => {
    const command = commandFor("hello");

    expect(command).toBe(`echo -n 'hello' ${SUFFIX}`);
    expect(command).not.toContain("\n");
  });

  it("preserves spaces exactly", () => {
    expect(commandFor("hello world")).toBe(`echo -n 'hello world' ${SUFFIX}`);
    expect(commandFor("  padded  ")).toBe(`echo -n '  padded  ' ${SUFFIX}`);
    expect(commandFor(" ")).toBe(`echo -n ' ' ${SUFFIX}`);
  });

  it("escapes single quotes in the message", () => {
    expect(commandFor("it's")).toBe(`echo -n 'it'\\''s' ${SUFFIX}`);
  });

  it("keeps newlines as literal bytes instead of splitting the pipeline", () => {
    const command = commandFor("line1\nline2");

    expect(command).toBe(`echo -n 'line1\nline2' ${SUFFIX}`);
    // 换行只存在于被引用的原文里，管道与 gpg 参数没有换行。
    expect(command.split("|").length).toBe(2);
  });

  it("quotes shell metacharacters instead of expanding them", () => {
    const message = "$HOME $(id) `id` * ; && rm -rf /";
    const command = commandFor(message);

    expect(command).toBe(`echo -n '${message}' ${SUFFIX}`);
    expect(command.startsWith(`echo -n '`)).toBe(true);
    expect(command.indexOf("|")).toBeGreaterThan(command.indexOf(message));
  });

  it("quotes the fingerprint and does not force a subkey with '!'", () => {
    expect(commandFor("hi", "ABCD'1234")).toBe(`echo -n 'hi' | gpg --local-user 'ABCD'\\''1234' --detach-sign --armor`);
    expect(commandFor("hi")).not.toContain("!");
  });

  it("normalizes whitespace and case in the fingerprint", () => {
    expect(commandFor("hi", `  abcd 1234  `)).toBe(`echo -n 'hi' | gpg --local-user 'ABCD1234' --detach-sign --armor`);
    expect(commandFor("hi", "abcd\t1234\nef56")).toBe(
      `echo -n 'hi' | gpg --local-user 'ABCD1234EF56' --detach-sign --armor`,
    );
  });

  it("uses printf for messages starting with '-'", () => {
    expect(commandFor("-n")).toBe(`printf '%s' '-n' ${SUFFIX}`);
    expect(commandFor("--help")).toBe(`printf '%s' '--help' ${SUFFIX}`);
    expect(commandFor("- hello")).toBe(`printf '%s' '- hello' ${SUFFIX}`);
  });

  it("uses printf for messages containing backslashes", () => {
    expect(commandFor("foo\\nbar")).toBe(`printf '%s' 'foo\\nbar' ${SUFFIX}`);
    expect(commandFor("C:\\tmp")).toBe(`printf '%s' 'C:\\tmp' ${SUFFIX}`);
  });

  it("keeps the echo -n form for ordinary messages", () => {
    expect(commandFor("plain text")).toBe(`echo -n 'plain text' ${SUFFIX}`);
    expect(commandFor("a - b")).toBe(`echo -n 'a - b' ${SUFFIX}`);
  });

  it("refuses to build a misleading command for an empty message", () => {
    expect(() => commandFor("")).toThrow(RangeError);
  });

  it("refuses to build a command without a fingerprint", () => {
    expect(() => commandFor("hi", "")).toThrow(RangeError);
    expect(() => commandFor("hi", "   ")).toThrow(RangeError);
  });
});

describe("powershellEscape", () => {
  it("wraps plain and empty values in single quotes", () => {
    expect(powershellEscape("hello")).toBe("'hello'");
    expect(powershellEscape("")).toBe("''");
  });

  it("doubles embedded single quotes", () => {
    expect(powershellEscape("it's")).toBe("'it''s'");
    expect(powershellEscape("''")).toBe("''''''");
  });

  it("keeps PowerShell metacharacters literal inside quotes", () => {
    expect(powershellEscape("$HOME `id` $(rm -rf /)")).toBe("'$HOME `id` $(rm -rf /)'");
  });

  it("keeps newlines literal inside quotes", () => {
    expect(powershellEscape("a\nb")).toBe("'a\nb'");
  });
});

describe("createPowerShellSignCommand", () => {
  const PREFIX = "$f=[IO.Path]::GetTempFileName(); [IO.File]::WriteAllText($f,$m,[Text.UTF8Encoding]::new($false));";
  const SUFFIX = `gpg --local-user '${FINGERPRINT}' --detach-sign --armor --output - $f; Remove-Item $f`;
  const psCommandFor = (message: string, fingerprint = FINGERPRINT): string =>
    createPowerShellSignCommand({ message, fingerprint });

  it("writes a BOM-less UTF-8 temp file instead of piping echo", () => {
    const command = psCommandFor("hello");

    expect(command).toBe(`$m='hello'; ${PREFIX} ${SUFFIX}`);
    expect(command).not.toContain("echo");
    expect(command).not.toContain("|");
  });

  it("writes UTF-8 without BOM and removes the temp file", () => {
    const command = psCommandFor("hello");

    expect(command).toContain("[Text.UTF8Encoding]::new($false)");
    expect(command).toContain("--output - $f");
    expect(command.endsWith("; Remove-Item $f")).toBe(true);
  });

  it("preserves spaces exactly", () => {
    expect(psCommandFor("hello world")).toBe(`$m='hello world'; ${PREFIX} ${SUFFIX}`);
    expect(psCommandFor("  padded  ")).toBe(`$m='  padded  '; ${PREFIX} ${SUFFIX}`);
  });

  it("doubles single quotes in the message", () => {
    expect(psCommandFor("it's")).toBe(`$m='it''s'; ${PREFIX} ${SUFFIX}`);
  });

  it("keeps dollar signs literal instead of expanding variables", () => {
    const command = psCommandFor("cost $5 $HOME $(id)");

    expect(command).toBe(`$m='cost $5 $HOME $(id)'; ${PREFIX} ${SUFFIX}`);
  });

  it("keeps backticks literal instead of treating them as escapes", () => {
    expect(psCommandFor("`id` `n")).toBe("$m='`id` `n'; " + PREFIX + " " + SUFFIX);
  });

  it("keeps newlines literal and never appends a line ending", () => {
    const command = psCommandFor("line1\nline2");

    expect(command).toBe(`$m='line1\nline2'; ${PREFIX} ${SUFFIX}`);
    expect(command).not.toContain("\r\n");
    // 换行只在被引用的原文里，命令其余部分保持单行。
    expect(command.split("\n")).toHaveLength(2);
  });

  it("escapes the fingerprint and normalizes whitespace and case", () => {
    expect(psCommandFor("hi", `  abcd 1234  `)).toBe(
      `$m='hi'; ${PREFIX} gpg --local-user 'ABCD1234' --detach-sign --armor --output - $f; Remove-Item $f`,
    );
    expect(psCommandFor("hi", "ABCD'1234")).toContain("--local-user 'ABCD''1234'");
  });

  it("refuses to build a misleading command for an empty message", () => {
    expect(() => psCommandFor("")).toThrow(RangeError);
  });

  it("refuses to build a command without a fingerprint", () => {
    expect(() => psCommandFor("hi", "")).toThrow(RangeError);
    expect(() => psCommandFor("hi", "   ")).toThrow(RangeError);
  });
});

describe("detectPreferredShell", () => {
  it("selects PowerShell for Windows user agents", () => {
    expect(detectPreferredShell("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("powershell");
    expect(detectPreferredShell("Mozilla/5.0 (windows nt 6.1)")).toBe("powershell");
  });

  it("selects Unix for macOS, Linux, Android and iOS user agents", () => {
    expect(detectPreferredShell("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)")).toBe("unix");
    expect(detectPreferredShell("Mozilla/5.0 (X11; Linux x86_64)")).toBe("unix");
    expect(detectPreferredShell("Mozilla/5.0 (Linux; Android 14)")).toBe("unix");
    expect(detectPreferredShell("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)")).toBe("unix");
  });

  it("falls back to Unix without a user agent (SSR / Node)", () => {
    expect(detectPreferredShell()).toBe("unix");
    expect(detectPreferredShell(undefined)).toBe("unix");
    expect(detectPreferredShell(null)).toBe("unix");
    expect(detectPreferredShell("")).toBe("unix");
  });
});

describe("normalizeFingerprint", () => {
  it("strips all whitespace and uppercases", () => {
    expect(normalizeFingerprint("  abcd 1234 ef56\t7890\n")).toBe("ABCD1234EF567890");
  });

  it("leaves already canonical fingerprints unchanged", () => {
    expect(normalizeFingerprint(FINGERPRINT)).toBe(FINGERPRINT);
  });

  it("returns an empty string for empty or whitespace-only input", () => {
    expect(normalizeFingerprint("")).toBe("");
    expect(normalizeFingerprint(" \t\n")).toBe("");
  });
});

describe("formatPubKeyLongKeyId", () => {
  it.each([
    {
      name: "40 hex v4 fingerprint",
      input: "ABCD1234EF567890ABCD1234EF567890ABCD1234",
      expected: "EF56 7890 ABCD 1234",
    },
    {
      name: "64 hex v6 fingerprint",
      input: "0123456789ABCDEFFEDCBA987654321000112233445566778899AABBCCDDEEFF",
      expected: "0123 4567 89AB CDEF",
    },
    {
      name: "lowercase with whitespace",
      input: "  0123 4567 89ab\ncdef  ",
      expected: "0123 4567 89AB CDEF",
    },
    {
      name: "lowercase tab-separated 64 hex",
      input: "0123 4567 89ab cdef\tfedc ba98 7654 3210 0011 2233 4455 6677 8899 aabb ccdd eeff",
      expected: "0123 4567 89AB CDEF",
    },
  ])("formats $name as four groups of four", ({ input, expected }) => {
    const formatted = formatPubKeyLongKeyId(input);

    expect(formatted).toBe(expected);
    expect(formatted.split(" ")).toHaveLength(4);
    expect(formatted).toMatch(/^[0-9A-F]{4} [0-9A-F]{4} [0-9A-F]{4} [0-9A-F]{4}$/);
  });

  it("returns an empty string for empty or whitespace-only input", () => {
    expect(formatPubKeyLongKeyId("")).toBe("");
    expect(formatPubKeyLongKeyId(" \t\n")).toBe("");
  });
});

describe("producer bytes in a real POSIX shell", () => {
  const messages = ["plain text", "-n", "-", "--help", "foo\\nbar", "a'b", "line1\nline2", "$HOME `id` *"];

  it.each(["sh", "bash"])("%s reproduces the message exactly", async (shell) => {
    const child = await loadChildProcess();
    // 没有 node:child_process 或缺少该 shell 时只跳过集成部分，纯字符串断言仍然覆盖。
    if (!child || !shellAvailable(child, shell)) return;

    for (const message of messages) {
      const output = new TextDecoder().decode(child.execFileSync(shell, ["-c", producerOf(message)]));
      expect(output, `${shell} should reproduce ${JSON.stringify(message)}`).toBe(message);
    }
  });
});
