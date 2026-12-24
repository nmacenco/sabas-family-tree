// src/lib/tree/graph.ts
// The part of the family loaded in the browser, and which of it is visible. Pure: no React,
// no DB. See docs/decisions/2026-12-24-tree-visualization.md.
import type { ParentChildKind } from "@/db/schema/enums";
import type { TreePersonItem } from "./dto";

export type TreeParentLink = { childId: string; parentId: string; kind: ParentChildKind };

export type TreeUnion = {
  id: string;
  personAId: string;
  personBId: string;
  startDate: string | null;
  hasEnded: boolean;
};

export type TreeGraph = {
  persons: Record<string, TreePersonItem>;
  parentLinks: TreeParentLink[];
  unions: TreeUnion[];
};

/** Generations of ancestors shown above the focus. */
export const ANCESTOR_GENERATIONS = 2;

export const EMPTY_GRAPH: TreeGraph = { persons: {}, parentLinks: [], unions: [] };

const linkKey = ({ parentId, childId }: TreeParentLink) => `${parentId}>${childId}`;

/** Union of two graphs; `b` wins on the same person, link or union. */
export function mergeGraphs(a: TreeGraph, b: TreeGraph): TreeGraph {
  const links = new Map(a.parentLinks.map((link) => [linkKey(link), link]));
  for (const link of b.parentLinks) links.set(linkKey(link), link);
  const unions = new Map(a.unions.map((union) => [union.id, union]));
  for (const union of b.unions) unions.set(union.id, union);
  return {
    persons: { ...a.persons, ...b.persons },
    parentLinks: [...links.values()],
    unions: [...unions.values()],
  };
}

/** Code-point order, as in the canonical pair of partnerships: stable across locales. */
export function compareIds(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

export function parentIdsOf(graph: TreeGraph, personId: string): string[] {
  return graph.parentLinks
    .filter((link) => link.childId === personId)
    .map((link) => link.parentId)
    .sort(compareIds);
}

export function childIdsOf(graph: TreeGraph, personId: string): string[] {
  return graph.parentLinks
    .filter((link) => link.parentId === personId)
    .map((link) => link.childId)
    .sort(compareIds);
}

export function otherMember(union: TreeUnion, personId: string): string {
  return union.personAId === personId ? union.personBId : union.personAId;
}

export function unionsOf(graph: TreeGraph, personId: string): TreeUnion[] {
  return graph.unions.filter(
    (union) => union.personAId === personId || union.personBId === personId,
  );
}

export function partnerIdsOf(graph: TreeGraph, personId: string): string[] {
  return unionsOf(graph, personId)
    .map((union) => otherMember(union, personId))
    .sort(compareIds);
}

export type VisibilityInput = {
  graph: TreeGraph;
  focusId: string;
  expandedIds: readonly string[];
};

function ancestorIds(graph: TreeGraph, focusId: string): string[] {
  const ancestors: string[] = [];
  let generation = [focusId];
  for (let step = 0; step < ANCESTOR_GENERATIONS; step += 1) {
    generation = generation.flatMap((id) => parentIdsOf(graph, id));
    ancestors.push(...generation);
  }
  return ancestors;
}

/** Children of an expanded person, the partners they come from, and its other partners. */
function expansionOf(graph: TreeGraph, personId: string): string[] {
  const children = childIdsOf(graph, personId);
  const coParents = children.flatMap((childId) => parentIdsOf(graph, childId));
  return [...children, ...coParents, ...partnerIdsOf(graph, personId)];
}

/**
 * Ids drawn on the canvas: the focus and its partners, two generations of ancestors and,
 * for each visible expanded person, one generation of descendants. Collapsing removes the
 * id from `expandedIds`; the loaded data stays in the graph.
 */
export function visibleIds({ graph, focusId, expandedIds }: VisibilityInput): Set<string> {
  if (!graph.persons[focusId]) return new Set();
  const visible = new Set<string>();
  const add = (id: string) => {
    if (graph.persons[id]) visible.add(id);
  };
  [focusId, ...partnerIdsOf(graph, focusId), ...ancestorIds(graph, focusId)].forEach(add);

  const expanded = new Set(expandedIds);
  const done = new Set<string>();
  let pending = [...visible].filter((id) => expanded.has(id));
  while (pending.length > 0) {
    pending.forEach((id) => done.add(id));
    const revealed = pending.flatMap((id) => expansionOf(graph, id));
    revealed.forEach(add);
    pending = revealed.filter((id) => visible.has(id) && expanded.has(id) && !done.has(id));
  }
  return visible;
}

/** The graph restricted to the visible persons and the links and unions among them. */
export function visibleSubgraph(input: VisibilityInput): TreeGraph {
  const ids = visibleIds(input);
  const { graph } = input;
  const persons: Record<string, TreePersonItem> = {};
  for (const id of ids) {
    const person = graph.persons[id];
    if (person) persons[id] = person;
  }
  return {
    persons,
    parentLinks: graph.parentLinks.filter((l) => ids.has(l.childId) && ids.has(l.parentId)),
    unions: graph.unions.filter((u) => ids.has(u.personAId) && ids.has(u.personBId)),
  };
}
