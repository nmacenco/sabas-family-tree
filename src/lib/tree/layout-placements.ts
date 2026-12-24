// src/lib/tree/layout-placements.ts
// Sizes of the canvas and the positions being assigned. Positions are node centers; the
// canvas converts them to React Flow's top-left origin.
import type { TreeGraph } from "./graph";

export const CARD_WIDTH = 208;
export const CARD_HEIGHT = 88;
export const UNION_WIDTH = 12;
/** Minimum horizontal space between two neighbors of a row. */
export const NODE_GAP = 24;
/** Space between the blocks of two siblings. */
export const FAMILY_GAP = 48;
export const ROW_HEIGHT = 184;
/** Distance between the centers of a couple, with their union node in between. */
export const COUPLE_SPACING = CARD_WIDTH + 2 * NODE_GAP + UNION_WIDTH;

export type NodeKind = "person" | "union";

export type Placement = { id: string; kind: NodeKind; x: number; gen: number; width: number };

export type LayoutContext = {
  graph: TreeGraph;
  /** Persons already given a place in some block: each person is drawn once. */
  claimed: Set<string>;
  placements: Map<string, Placement>;
};

export function createContext(graph: TreeGraph): LayoutContext {
  return { graph, claimed: new Set(), placements: new Map() };
}

export function unionNodeId(unionId: string): string {
  return `union:${unionId}`;
}

/** The first placement wins: a person reachable twice keeps its first position. */
export function placePerson(ctx: LayoutContext, id: string, x: number, gen: number): void {
  if (ctx.placements.has(id)) return;
  ctx.placements.set(id, { id, kind: "person", x, gen, width: CARD_WIDTH });
}

export function placeUnion(ctx: LayoutContext, unionId: string, x: number, gen: number): void {
  const id = unionNodeId(unionId);
  if (ctx.placements.has(id)) return;
  ctx.placements.set(id, { id, kind: "union", x, gen, width: UNION_WIDTH });
}
