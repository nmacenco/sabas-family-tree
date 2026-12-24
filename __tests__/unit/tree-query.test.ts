import { describe, expect, it } from "vitest";
import { MAX_EXPANDED, MAX_ZOOM, MIN_ZOOM, parseTreeQuery } from "@/lib/tree/query";

const A = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e";
const B = "7a6b5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d";

const parse = (query: string) => parseTreeQuery(new URLSearchParams(query));

describe("parseTreeQuery", () => {
  it("reads a valid focus", () => {
    expect(parse(`focus=${A}`).focusId).toBe(A);
  });

  it.each(["", "focus=", "focus=not-a-uuid", "focus=1"])("ignores focus in %j", (query) => {
    expect(parse(query).focusId).toBeNull();
  });

  it("reads expanded ids, dropping duplicates and invalid ids", () => {
    expect(parse(`expanded=${A},${B},${A},nope,`).expandedIds).toEqual([A, B]);
  });

  it("caps the expanded ids", () => {
    const ids = Array.from(
      { length: MAX_EXPANDED + 5 },
      (_, index) => `${index.toString(16).padStart(8, "0")}-4d5a-4b6c-8d7e-9f0a1b2c3d4e`,
    );
    expect(parse(`expanded=${ids.join(",")}`).expandedIds).toHaveLength(MAX_EXPANDED);
  });

  it("reads a complete viewport", () => {
    expect(parse("x=-120.5&y=40&zoom=1.25").viewport).toEqual({ x: -120.5, y: 40, zoom: 1.25 });
  });

  it("clamps the zoom to the canvas limits", () => {
    expect(parse("x=0&y=0&zoom=99").viewport?.zoom).toBe(MAX_ZOOM);
    expect(parse("x=0&y=0&zoom=0").viewport?.zoom).toBe(MIN_ZOOM);
  });

  it.each([
    "x=NaN&y=0&zoom=1",
    "x=0&y=Infinity&zoom=1",
    "x=0&y=0",
    "x=&y=0&zoom=1",
    "x=a&y=0&zoom=1",
  ])("ignores an incomplete or invalid viewport: %s", (query) => {
    expect(parse(query).viewport).toBeNull();
  });
});
