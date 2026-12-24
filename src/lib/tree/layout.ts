// src/lib/tree/layout.ts
// Deterministic layout of the visible tree. One row per generation: the focus at 0, its
// ancestors above (negative) and the expanded descendants below. Blocks give each node a
// desired position; a final sweep per row removes any overlap, keeping the order.
import { childIdsOf, compareIds, parentIdsOf, partnerIdsOf, type TreeGraph } from "./graph";
import { buildEdges, type LayoutEdge } from "./layout-edges";
import { buildFamily, familyWidth, placeFamily, sortPersons, type Family } from "./layout-family";
import {
  CARD_WIDTH,
  COUPLE_SPACING,
  FAMILY_GAP,
  NODE_GAP,
  ROW_HEIGHT,
  createContext,
  placePerson,
  placeUnion,
  unionNodeId,
  type LayoutContext,
  type NodeKind,
  type Placement,
} from "./layout-placements";

export type LayoutNode = { kind: NodeKind; id: string; x: number; y: number };

export type TreeLayout = { nodes: LayoutNode[]; edges: LayoutEdge[] };

function claimAll(ctx: LayoutContext, ids: readonly string[]): string[] {
  const unclaimed = ids.filter((id) => !ctx.claimed.has(id));
  unclaimed.forEach((id) => ctx.claimed.add(id));
  return unclaimed;
}

function xOf(ctx: LayoutContext, id: string): number {
  return ctx.placements.get(id)?.x ?? 0;
}

/** Places persons centered on `centerX`, with a union node between adjacent partners. */
function placeCoupleRow(ctx: LayoutContext, ids: readonly string[], row: RowSpec): void {
  const first = row.centerX - (row.spacing * (ids.length - 1)) / 2;
  ids.forEach((id, index) => placePerson(ctx, id, first + index * row.spacing, row.gen));
  ids.slice(1).forEach((id, index) => {
    const previous = ids[index] ?? id;
    const union = ctx.graph.unions.find(
      (candidate) =>
        (candidate.personAId === previous && candidate.personBId === id) ||
        (candidate.personAId === id && candidate.personBId === previous),
    );
    if (union) placeUnion(ctx, union.id, (xOf(ctx, previous) + xOf(ctx, id)) / 2, row.gen);
  });
}

type RowSpec = { centerX: number; gen: number; spacing: number };

function rowSpan(count: number): number {
  return count * CARD_WIDTH + Math.max(0, count - 1) * (COUPLE_SPACING - CARD_WIDTH);
}

type Ancestry = { parents: string[]; grandparents: Map<string, string[]> };

function claimAncestry(ctx: LayoutContext, focusId: string): Ancestry {
  const parents = claimAll(ctx, parentIdsOf(ctx.graph, focusId));
  const grandparents = new Map(
    parents.map((id) => [id, claimAll(ctx, parentIdsOf(ctx.graph, id))]),
  );
  return { parents, grandparents };
}

function placeAncestry(ctx: LayoutContext, { parents, grandparents }: Ancestry, focusX: number) {
  const widest = Math.max(0, ...[...grandparents.values()].map((ids) => rowSpan(ids.length)));
  const spacing = Math.max(COUPLE_SPACING, widest + FAMILY_GAP);
  placeCoupleRow(ctx, parents, { centerX: focusX, gen: -1, spacing });
  for (const parentId of parents) {
    const ids = grandparents.get(parentId) ?? [];
    placeCoupleRow(ctx, ids, { centerX: xOf(ctx, parentId), gen: -2, spacing: COUPLE_SPACING });
  }
}

/** Families placed one after another, leftwards or rightwards from `edge`. */
function placeFamilies(ctx: LayoutContext, families: Family[], side: SideSpec): void {
  let edge = side.edge;
  for (const family of families) {
    const width = familyWidth(family);
    const left = side.direction === "right" ? edge : edge - width;
    placeFamily(ctx, family, left, side.gen);
    edge = side.direction === "right" ? edge + width + FAMILY_GAP : edge - width - FAMILY_GAP;
  }
}

type SideSpec = { edge: number; gen: number; direction: "left" | "right" };

function buildFamilies(ctx: LayoutContext, ids: readonly string[]): Family[] {
  const claimed = claimAll(ctx, sortPersons(ctx.graph, ids));
  return claimed.map((id) => buildFamily(ctx, id));
}

/** Children of the focus's parents (siblings) and of its grandparents (uncles). */
function placeCollaterals(ctx: LayoutContext, ancestry: Ancestry, focusRight: number): void {
  const { graph } = ctx;
  const siblings = buildFamilies(
    ctx,
    ancestry.parents.flatMap((id) => childIdsOf(graph, id)),
  );
  placeFamilies(ctx, siblings, { edge: focusRight + FAMILY_GAP, gen: 0, direction: "right" });
  ancestry.parents.forEach((parentId, index) => {
    const grandparents = ancestry.grandparents.get(parentId) ?? [];
    const uncles = buildFamilies(
      ctx,
      grandparents.flatMap((id) => childIdsOf(graph, id)),
    );
    const isFirst = index === 0;
    const offset = CARD_WIDTH / 2 + FAMILY_GAP;
    const edge = isFirst ? xOf(ctx, parentId) - offset : xOf(ctx, parentId) + offset;
    placeFamilies(ctx, uncles, { edge, gen: -1, direction: isFirst ? "left" : "right" });
  });
}

function inferGeneration(ctx: LayoutContext, id: string): number | undefined {
  const { graph, placements } = ctx;
  const partner = partnerIdsOf(graph, id).find((other) => placements.has(other));
  if (partner) return placements.get(partner)?.gen;
  const child = childIdsOf(graph, id).find((other) => placements.has(other));
  if (child) return (placements.get(child)?.gen ?? 0) - 1;
  const parent = parentIdsOf(graph, id).find((other) => placements.has(other));
  if (parent) return (placements.get(parent)?.gen ?? 0) + 1;
  return undefined;
}

function rowEnd(ctx: LayoutContext, gen: number): number {
  const xs = [...ctx.placements.values()].filter((p) => p.gen === gen).map((p) => p.x);
  return xs.length > 0 ? Math.max(...xs) + CARD_WIDTH / 2 : -CARD_WIDTH / 2;
}

/** Visible persons outside every block (e.g. a second partner of a grandparent). */
function placeLeftovers(ctx: LayoutContext): void {
  let pending = Object.keys(ctx.graph.persons)
    .filter((id) => !ctx.placements.has(id))
    .sort(compareIds);
  while (pending.length > 0) {
    const [next, ...rest] = pending;
    if (next === undefined) return;
    const gen = inferGeneration(ctx, next) ?? 0;
    placePerson(ctx, next, rowEnd(ctx, gen) + NODE_GAP + CARD_WIDTH / 2, gen);
    pending = rest;
  }
}

/** Unions whose members ended up in different blocks: the node goes between them. */
function placeRemainingUnions(ctx: LayoutContext): void {
  for (const union of ctx.graph.unions) {
    const [a, b] = [ctx.placements.get(union.personAId), ctx.placements.get(union.personBId)];
    if (!a || !b || ctx.placements.has(unionNodeId(union.id))) continue;
    placeUnion(ctx, union.id, (a.x + b.x) / 2, a.gen);
  }
}

/** Pushes nodes rightwards until no two neighbors of a row overlap; order is kept. */
function sweepRows(placements: Iterable<Placement>): Placement[] {
  const rows = new Map<number, Placement[]>();
  for (const placement of placements) {
    rows.set(placement.gen, [...(rows.get(placement.gen) ?? []), { ...placement }]);
  }
  return [...rows.values()].flatMap((row) => {
    const sorted = row.sort((left, right) => left.x - right.x || compareIds(left.id, right.id));
    sorted.forEach((current, index) => {
      const previous = sorted[index - 1];
      if (!previous) return;
      const minX = previous.x + previous.width / 2 + NODE_GAP + current.width / 2;
      current.x = Math.max(current.x, minX);
    });
    return sorted;
  });
}

/** Expects the visible subgraph (see `visibleSubgraph`). */
export function layoutTree(graph: TreeGraph, focusId: string): TreeLayout {
  if (!graph.persons[focusId]) return { nodes: [], edges: [] };
  const ctx = createContext(graph);
  const focusFamily = buildFamily(ctx, focusId);
  const ancestry = claimAncestry(ctx, focusId);
  const focusWidth = familyWidth(focusFamily);
  placeFamily(ctx, focusFamily, -focusWidth / 2, 0);
  placeAncestry(ctx, ancestry, xOf(ctx, focusId));
  placeCollaterals(ctx, ancestry, focusWidth / 2);
  placeLeftovers(ctx);
  placeRemainingUnions(ctx);

  const placed = sweepRows(ctx.placements.values());
  const positions = new Map(placed.map((placement) => [placement.id, placement]));
  return {
    nodes: placed
      .map(({ kind, id, x, gen }) => ({ kind, id, x, y: gen * ROW_HEIGHT }))
      .sort((left, right) => compareIds(left.id, right.id)),
    edges: buildEdges(graph, positions),
  };
}
