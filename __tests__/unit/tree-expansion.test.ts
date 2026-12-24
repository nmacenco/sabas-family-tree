import { describe, expect, it } from "vitest";
import { isExpanded, toggleExpanded } from "@/lib/tree/expansion";

describe("toggleExpanded", () => {
  it("expands a collapsed person at the end", () => {
    expect(toggleExpanded(["a"], "b")).toEqual(["a", "b"]);
  });

  it("collapses an expanded person", () => {
    expect(toggleExpanded(["a", "b"], "a")).toEqual(["b"]);
  });

  it("does not mutate its input", () => {
    const expanded = ["a"];
    toggleExpanded(expanded, "b");
    expect(expanded).toEqual(["a"]);
  });
});

describe("isExpanded", () => {
  it("tells whether a person is expanded", () => {
    expect(isExpanded(["a"], "a")).toBe(true);
    expect(isExpanded(["a"], "b")).toBe(false);
  });
});
