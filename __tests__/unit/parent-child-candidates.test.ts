import { describe, expect, it } from "vitest";
import { candidateHref, candidatePagination } from "@/lib/parent-child/candidates";

describe("candidate pagination", () => {
  it("reaches the 26th candidate without requiring a name", () => {
    const href = candidateHref("me", "parent", undefined, 2);
    expect(href).toBe("/persons/me/relatives/new?role=parent&page=2");
    const search = new URL(href, "http://localhost").searchParams;
    expect(candidatePagination(search)).toEqual({ page: 2, limit: 25, offset: 25 });
  });

  it("preserves the role and search when returning to the first page", () => {
    expect(candidateHref("me", "child", "Ana & Luis", 1)).toBe(
      "/persons/me/relatives/new?role=child&q=Ana+%26+Luis",
    );
  });

  it("uses a fixed page size and ignores invalid page numbers", () => {
    expect(candidatePagination(new URLSearchParams("page=-2&limit=1"))).toEqual({
      page: 1,
      limit: 25,
      offset: 0,
    });
  });
});
