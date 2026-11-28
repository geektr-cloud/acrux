import { describe, expect, it } from "vitest";
import { sanitizeNext } from "./next";

describe("sanitizeNext", () => {
  it("defaults missing and empty values to /", () => {
    expect(sanitizeNext(undefined)).toBe("/");
    expect(sanitizeNext(null)).toBe("/");
    expect(sanitizeNext("")).toBe("/");
  });

  it("keeps same-origin paths", () => {
    expect(sanitizeNext("/")).toBe("/");
    expect(sanitizeNext("/dashboard")).toBe("/dashboard");
    expect(sanitizeNext("/dashboard?tab=settings#profile")).toBe("/dashboard?tab=settings#profile");
  });

  it("rejects absolute and protocol-relative URLs", () => {
    expect(sanitizeNext("https://evil.example")).toBe("/");
    expect(sanitizeNext("//evil.example")).toBe("/");
    expect(sanitizeNext("///evil.example")).toBe("/");
    expect(sanitizeNext("javascript:alert(1)")).toBe("/");
  });

  it("rejects backslashes and control characters", () => {
    expect(sanitizeNext("/\\evil.example")).toBe("/");
    expect(sanitizeNext("\\\\evil.example")).toBe("/");
    expect(sanitizeNext("/safe\r\nLocation: https://evil.example")).toBe("/");
    expect(sanitizeNext("/safe\u0000")).toBe("/");
    expect(sanitizeNext("/safe\u007f")).toBe("/");
  });

  it("limits the value to 256 Unicode characters", () => {
    expect(sanitizeNext(`/${"a".repeat(255)}`)).toBe(`/${"a".repeat(255)}`);
    expect(sanitizeNext(`/${"a".repeat(256)}`)).toBe("/");
    expect(sanitizeNext(`/${"中".repeat(255)}`)).toBe(`/${"中".repeat(255)}`);
    expect(sanitizeNext(`/${"中".repeat(256)}`)).toBe("/");
    expect(sanitizeNext(`/${"😀".repeat(256)}`)).toBe("/");
  });
});
