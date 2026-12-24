import { describe, expect, it } from "vitest";
import { buildTreeSearch, treeHref } from "@/lib/tree/url";

describe("buildTreeSearch", () => {
  it("keeps only the focus when nothing else is set", () => {
    expect(buildTreeSearch({ focusId: "a" })).toBe("focus=a");
  });

  it("keeps the expanded order and rounds the viewport", () => {
    const search = buildTreeSearch({
      focusId: "a",
      expandedIds: ["c", "b"],
      viewport: { x: 10.6, y: -3.2, zoom: 1.23456 },
    });
    expect(search).toBe("focus=a&expanded=c%2Cb&x=11&y=-3&zoom=1.23");
  });
});

describe("treeHref", () => {
  it("points to /tree", () => {
    expect(treeHref({ focusId: "a" })).toBe("/tree?focus=a");
  });
});
