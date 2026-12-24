import { describe, expect, it } from "vitest";
import { mergeGraphs, visibleIds, visibleSubgraph } from "@/lib/tree/graph";
import { buildGraph, treePerson } from "../helpers/tree-fixtures";

describe("mergeGraphs", () => {
  it("joins persons, links and unions without duplicates", () => {
    const a = buildGraph({
      persons: ["ana", "dad"],
      links: [["dad", "ana"]],
      unions: [["ana", "x"]],
    });
    const b = buildGraph({
      persons: [treePerson("ana", "1980-01-01"), "kid"],
      links: [
        ["dad", "ana"],
        ["ana", "kid"],
      ],
      unions: [["ana", "x"]],
    });
    const merged = mergeGraphs(a, b);
    expect(Object.keys(merged.persons).sort()).toEqual(["ana", "dad", "kid"]);
    expect(merged.persons.ana?.birthYear).toBe("1980");
    expect(merged.parentLinks).toHaveLength(2);
    expect(merged.unions).toHaveLength(1);
  });
});

const family = buildGraph({
  persons: ["ana", "partner", "dad", "gpa", "ggpa", "kid", "kidPartner", "grandkid", "sis"],
  links: [
    ["dad", "ana"],
    ["gpa", "dad"],
    ["ggpa", "gpa"],
    ["ana", "kid"],
    ["partner", "kid"],
    ["kid", "grandkid"],
    ["dad", "sis"],
  ],
  unions: [
    ["ana", "partner"],
    ["kid", "kidPartner"],
  ],
});

const ids = (expandedIds: string[] = [], focusId = "ana") =>
  [...visibleIds({ graph: family, focusId, expandedIds })].sort();

describe("visibleIds", () => {
  it("shows the focus, its partners and two generations of ancestors", () => {
    expect(ids()).toEqual(["ana", "dad", "gpa", "partner"]);
  });

  it("is empty for a focus missing from the graph", () => {
    expect(ids([], "nobody")).toEqual([]);
  });

  it("adds one generation of children and their other parents per expanded person", () => {
    expect(ids(["ana"])).toEqual(["ana", "dad", "gpa", "kid", "partner"]);
  });

  it("keeps expanding through visible expanded descendants", () => {
    expect(ids(["ana", "kid"])).toEqual([
      "ana",
      "dad",
      "gpa",
      "grandkid",
      "kid",
      "kidPartner",
      "partner",
    ]);
  });

  it("ignores an expanded person that is not visible", () => {
    expect(ids(["kid"])).toEqual(ids());
  });

  it("hides the whole branch when an ancestor of it collapses, even if loaded", () => {
    expect(ids(["kid"])).not.toContain("grandkid");
  });

  it("shows siblings when a parent is expanded", () => {
    expect(ids(["dad"])).toContain("sis");
  });
});

describe("visibleSubgraph", () => {
  it("keeps only the links and unions among visible persons", () => {
    const subgraph = visibleSubgraph({ graph: family, focusId: "ana", expandedIds: [] });
    expect(subgraph.parentLinks.map(({ childId }) => childId).sort()).toEqual(["ana", "dad"]);
    expect(subgraph.unions.map(({ id }) => id)).toEqual(["ana+partner"]);
  });
});
