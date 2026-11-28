import { describe, expect, it } from "vitest";
import { selectGithubEmail } from "./github";

describe("selectGithubEmail", () => {
  it("prefers a primary verified record with a non-empty email", () => {
    expect(
      selectGithubEmail(
        [
          { email: "secondary@example.com", verified: true },
          { email: "primary@example.com", primary: true, verified: true },
        ],
        "public@example.com",
      ),
    ).toEqual({ email: "primary@example.com", verified: true });
  });

  it("falls back to another verified record with a non-empty email", () => {
    expect(
      selectGithubEmail(
        [
          { email: "secondary@example.com", verified: true },
          { email: "unverified@example.com", primary: true, verified: false },
        ],
        "public@example.com",
      ),
    ).toEqual({ email: "secondary@example.com", verified: true });
  });

  it("never marks the public email verified through a verified record with an empty email", () => {
    expect(selectGithubEmail([{ email: "", primary: true, verified: true }], "public@example.com")).toEqual({
      email: "public@example.com",
      verified: false,
    });
  });

  it("treats whitespace-only emails as empty", () => {
    expect(selectGithubEmail([{ email: "   ", primary: true, verified: true }], "public@example.com")).toEqual({
      email: "public@example.com",
      verified: false,
    });
  });

  it("returns an unverified public email when no verified record has an email", () => {
    expect(
      selectGithubEmail(
        [
          { email: "", primary: true, verified: true },
          { email: "unverified@example.com", verified: false },
        ],
        "public@example.com",
      ),
    ).toEqual({ email: "public@example.com", verified: false });
  });
});
