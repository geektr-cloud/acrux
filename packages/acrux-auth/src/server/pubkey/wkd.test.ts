import { describe, expect, it } from "vitest";
import { parseWkdEmail, wkdHash, wkdUrls, zbase32Encode } from "./wkd";

describe("zbase32Encode", () => {
  it("encodes the RFC 6189 alphabet", () => {
    // z-base-32("") = ""; 0x00 -> "yy"; 0xff -> "9h".
    expect(zbase32Encode(new Uint8Array())).toBe("");
    expect(zbase32Encode(new Uint8Array([0x00]))).toBe("yy");
    expect(zbase32Encode(new Uint8Array([0xff]))).toBe("9h");
  });
});

describe("wkdHash", () => {
  it("matches GnuPG's official WKD vectors", async () => {
    await expect(wkdHash("Joe.Doe@Example.ORG")).resolves.toBe("iy9q119eutrkn8s1mk4r39qejnbu3n5q");
    await expect(wkdHash("alice@example.org")).resolves.toBe("kei1q4tipxxu1yj79k9kfukdhfy631xe");
    await expect(wkdHash("info@fwiep.nl")).resolves.toBe("mg6owx9w8c3ejg3tu31f4tha5n17d4rj");
  });

  it("lowercases only the ASCII local-part and ignores the domain", async () => {
    await expect(wkdHash("ÄLICE@example.org")).resolves.toBe(await wkdHash("ÄLICE@other.example"));
    await expect(wkdHash("ÄLICE@example.org")).resolves.not.toBe(await wkdHash("älice@example.org"));
  });
});

describe("wkdUrls", () => {
  it("builds the advanced and direct URLs with the unchanged local-part in l", async () => {
    const lookup = await wkdUrls("Joe.Doe@Example.ORG");

    expect(lookup).toMatchObject({
      address: "Joe.Doe@example.org",
      localPart: "Joe.Doe",
      domain: "example.org",
      hash: "iy9q119eutrkn8s1mk4r39qejnbu3n5q",
      advancedUrl:
        "https://openpgpkey.example.org/.well-known/openpgpkey/example.org/hu/iy9q119eutrkn8s1mk4r39qejnbu3n5q?l=Joe.Doe",
      directUrl: "https://example.org/.well-known/openpgpkey/hu/iy9q119eutrkn8s1mk4r39qejnbu3n5q?l=Joe.Doe",
    });
  });

  it("percent-escapes the l parameter", async () => {
    const lookup = await wkdUrls("joe+wkd@example.org");

    expect(lookup.advancedUrl).toContain("?l=joe%2Bwkd");
    expect(lookup.directUrl).toContain("?l=joe%2Bwkd");
  });

  it("rejects malformed emails", () => {
    expect(() => parseWkdEmail("no-at-sign")).toThrowError(/Invalid email/);
    expect(() => parseWkdEmail("@example.org")).toThrowError(/Invalid email/);
    expect(() => parseWkdEmail("alice@")).toThrowError(/Invalid email/);
    expect(() => parseWkdEmail("alice@exa mple.org")).toThrowError(/Invalid email/);
  });
});
