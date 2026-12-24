import { describe, expect, it } from "vitest";
import { candidateHref } from "@/lib/parent-child/candidates";

describe("candidateHref", () => {
  it("reaches the second page without requiring a name", () => {
    expect(candidateHref("me", "parent", undefined, 2)).toBe(
      "/persons/me/relatives/new?role=parent&page=2",
    );
  });

  it("preserves the role and search when returning to the first page", () => {
    expect(candidateHref("me", "child", "Ana & Luis", 1)).toBe(
      "/persons/me/relatives/new?role=child&q=Ana+%26+Luis",
    );
  });
});
