// __tests__/helpers/tree-fixtures.ts
// Invented family trees for the pure tree modules (layout, visibility).
import type { TreePersonItem } from "@/lib/tree/dto";
import type { TreeGraph, TreeParentLink, TreeUnion } from "@/lib/tree/graph";

export function treePerson(id: string, birthDate: string | null = null): TreePersonItem {
  return {
    id,
    name: id,
    isDoubtful: false,
    birthYear: birthDate ? birthDate.slice(0, 4) : null,
    deathYear: null,
    inTree: true,
    details: {
      birth: { date: birthDate, precision: birthDate ? "exact" : "unknown" },
      birthNote: null,
      birthPlace: null,
      death: { date: null, precision: "unknown" },
      deathNote: null,
      deathPlace: null,
    },
    childCount: 0,
  };
}

type GraphSpec = {
  persons: (string | TreePersonItem)[];
  /** [parentId, childId] pairs, all biological. */
  links?: [string, string][];
  /** [personAId, personBId, startDate?] triples. */
  unions?: [string, string, (string | null)?][];
};

export function buildGraph({ persons, links = [], unions = [] }: GraphSpec): TreeGraph {
  const items = persons.map((person) => (typeof person === "string" ? treePerson(person) : person));
  const parentLinks: TreeParentLink[] = links.map(([parentId, childId]) => ({
    parentId,
    childId,
    kind: "biological",
  }));
  const treeUnions: TreeUnion[] = unions.map(([personAId, personBId, startDate = null]) => ({
    id: `${personAId}+${personBId}`,
    personAId,
    personBId,
    startDate,
    hasEnded: false,
  }));
  return {
    persons: Object.fromEntries(items.map((item) => [item.id, item])),
    parentLinks,
    unions: treeUnions,
  };
}
