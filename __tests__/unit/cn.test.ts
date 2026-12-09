import { describe, expect, it } from "vitest";
import { cn } from "@/lib/cn";

describe("cn", () => {
  it("joins classes with a single space", () => {
    expect(cn("text-foreground", "p-4")).toBe("text-foreground p-4");
  });

  it("drops falsy values (false, null, undefined)", () => {
    expect(cn("p-4", false, null, undefined, "m-2")).toBe("p-4 m-2");
  });

  it("returns an empty string for empty input or no arguments", () => {
    expect(cn("")).toBe("");
    expect(cn()).toBe("");
    expect(cn(false, null, undefined)).toBe("");
  });

  it("collapses multiple spaces, tabs and newlines", () => {
    expect(cn("  p-4   m-2 ", "\tflex\n gap-2  ")).toBe("p-4 m-2 flex gap-2");
  });

  it("ignores whitespace-only strings", () => {
    expect(cn("   ", "rounded-md")).toBe("rounded-md");
  });
});
