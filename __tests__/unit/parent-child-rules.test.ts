import { describe, expect, it } from "vitest";
import { toParentEdge } from "@/lib/parent-child/role";
import {
  checkLinkRules,
  createsCycle,
  hasBirthOrderConflict,
  isDuplicateLink,
  type ParentLink,
} from "@/lib/parent-child/rules";
import type { PartialDate } from "@/lib/partial-date";

const UNKNOWN: PartialDate = { date: null, precision: "unknown" };

function year(value: number, precision: "year" | "approx" = "year"): PartialDate {
  return { date: `${value}-01-01`, precision };
}

function link(parentId: string, childId: string, kind: ParentLink["kind"] = "biological") {
  return { parentId, childId, kind };
}

describe("createsCycle", () => {
  it("detects a direct cycle", () => {
    expect(createsCycle([link("a", "b")], link("b", "a"))).toBe(true);
  });

  it("detects an indirect cycle", () => {
    const edges = [link("a", "b"), link("b", "c"), link("c", "d")];
    expect(createsCycle(edges, link("d", "a"))).toBe(true);
  });

  it("counts non-biological links", () => {
    expect(createsCycle([link("a", "b", "adoptive")], link("b", "a", "step"))).toBe(true);
  });

  it("accepts a link to an unrelated person", () => {
    expect(createsCycle([link("a", "b")], link("c", "b"))).toBe(false);
  });

  it("accepts parents that share an ancestor", () => {
    const edges = [link("a", "b"), link("a", "c"), link("b", "d"), link("c", "d")];
    expect(createsCycle(edges, link("d", "e"))).toBe(false);
  });
});

describe("hasBirthOrderConflict", () => {
  it.each([
    ["earlier year", year(1950), year(1980), false],
    ["same year", year(1980), year(1980), true],
    ["later year", year(1990), year(1980), true],
    ["same approximate year", year(1980, "approx"), year(1980), true],
    ["unknown parent date", UNKNOWN, year(1980), false],
    ["unknown child date", year(1980), UNKNOWN, false],
  ])("parent born in an %s", (_case, parent, child, expected) => {
    expect(hasBirthOrderConflict(parent, child)).toBe(expected);
  });
});

describe("isDuplicateLink", () => {
  it("matches the same pair in the same direction only", () => {
    expect(isDuplicateLink([link("a", "b")], link("a", "b", "step"))).toBe(true);
    expect(isDuplicateLink([link("a", "b")], link("b", "a"))).toBe(false);
  });
});

describe("checkLinkRules", () => {
  const births = { parentBirth: UNKNOWN, childBirth: UNKNOWN };
  const twoParents = [link("a", "c"), link("b", "c")];

  it("accepts a valid link", () => {
    expect(checkLinkRules({ link: link("b", "c"), links: [link("a", "c")], ...births })).toBeNull();
  });

  it("rejects a third biological parent", () => {
    expect(checkLinkRules({ link: link("d", "c"), links: twoParents, ...births })).toBe(
      "parentChild.validation.tooManyBiologicalParents",
    );
  });

  it("accepts an adoptive parent besides two biological ones", () => {
    const adoptive = link("d", "c", "adoptive");
    expect(checkLinkRules({ link: adoptive, links: twoParents, ...births })).toBeNull();
  });

  it("checks the birth order of biological parents only", () => {
    const younger = { parentBirth: year(1990), childBirth: year(1980) };
    expect(checkLinkRules({ link: link("a", "b"), links: [], ...younger })).toBe(
      "parentChild.validation.birthOrderConflict",
    );
    expect(checkLinkRules({ link: link("a", "b", "step"), links: [], ...younger })).toBeNull();
  });

  it("rejects a cycle", () => {
    expect(checkLinkRules({ link: link("b", "a"), links: [link("a", "b")], ...births })).toBe(
      "parentChild.validation.cycle",
    );
  });
});

describe("toParentEdge", () => {
  it("sets the direction from the role of the relative", () => {
    expect(toParentEdge("me", "other", "parent")).toEqual({ childId: "me", parentId: "other" });
    expect(toParentEdge("me", "other", "child")).toEqual({ childId: "other", parentId: "me" });
  });
});
