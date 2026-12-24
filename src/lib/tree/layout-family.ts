// src/lib/tree/layout-family.ts
// Descendant blocks: a person, its partners in the same row and, below, the blocks of its
// children grouped by the union they come from. A block is as wide as the wider of its row
// and its children, so sibling blocks never overlap.
import {
  childIdsOf,
  compareIds,
  otherMember,
  parentIdsOf,
  unionsOf,
  type TreeGraph,
  type TreeUnion,
} from "./graph";
import {
  CARD_WIDTH,
  FAMILY_GAP,
  NODE_GAP,
  UNION_WIDTH,
  placePerson,
  placeUnion,
  type LayoutContext,
} from "./layout-placements";

type FamilyGroup = {
  union: TreeUnion | null;
  /** Null when the partner is drawn in another block. */
  partnerId: string | null;
  children: Family[];
};

export type Family = { personId: string; groups: FamilyGroup[] };

/** Unions by start date, unknown starts last; then by id. */
export function sortUnions(unions: readonly TreeUnion[]): TreeUnion[] {
  return [...unions].sort((left, right) => {
    if (left.startDate !== right.startDate) {
      if (left.startDate === null) return 1;
      if (right.startDate === null) return -1;
      return compareIds(left.startDate, right.startDate);
    }
    return compareIds(left.id, right.id);
  });
}

/** Children by birth date, unknown births last; then by id. */
export function sortPersons(graph: TreeGraph, ids: readonly string[]): string[] {
  const birth = (id: string) => graph.persons[id]?.details.birth.date ?? null;
  return [...new Set(ids)].sort((left, right) => {
    const [leftBirth, rightBirth] = [birth(left), birth(right)];
    if (leftBirth !== rightBirth) {
      if (leftBirth === null) return 1;
      if (rightBirth === null) return -1;
      return compareIds(leftBirth, rightBirth);
    }
    return compareIds(left, right);
  });
}

function claimPartner(ctx: LayoutContext, partnerId: string): string | null {
  if (ctx.claimed.has(partnerId)) return null;
  ctx.claimed.add(partnerId);
  return partnerId;
}

/** The group of the union between `personId` and another parent of the child, if any. */
function groupFor(
  graph: TreeGraph,
  { personId, groups, solo }: { personId: string; groups: FamilyGroup[]; solo: FamilyGroup },
  childId: string,
): FamilyGroup {
  const parents = parentIdsOf(graph, childId);
  const shared = groups.find(
    ({ union }) => union !== null && parents.includes(otherMember(union, personId)),
  );
  return shared ?? solo;
}

/** Builds the block of `personId`, claiming every person it draws. */
export function buildFamily(ctx: LayoutContext, personId: string): Family {
  const { graph } = ctx;
  ctx.claimed.add(personId);
  const solo: FamilyGroup = { union: null, partnerId: null, children: [] };
  const groups: FamilyGroup[] = [
    solo,
    ...sortUnions(unionsOf(graph, personId)).map((union) => ({
      union,
      partnerId: claimPartner(ctx, otherMember(union, personId)),
      children: [],
    })),
  ];
  const children = sortPersons(graph, childIdsOf(graph, personId)).filter(
    (id) => !ctx.claimed.has(id),
  );
  // Claimed before recursing, so a deeper block never takes a sibling.
  children.forEach((id) => ctx.claimed.add(id));
  for (const childId of children) {
    groupFor(graph, { personId, groups, solo }, childId).children.push(buildFamily(ctx, childId));
  }
  return { personId, groups };
}

function rowWidth(family: Family): number {
  return family.groups.reduce((width, { union, partnerId }) => {
    if (!union) return width;
    const partner = partnerId ? NODE_GAP + CARD_WIDTH : 0;
    return width + NODE_GAP + UNION_WIDTH + partner;
  }, CARD_WIDTH);
}

function childFamilies(family: Family): Family[] {
  return family.groups.flatMap(({ children }) => children);
}

const widths = new WeakMap<Family, number>();

function childrenWidth(family: Family): number {
  const children = childFamilies(family);
  const total = children.reduce((sum, child) => sum + familyWidth(child), 0);
  return total + FAMILY_GAP * Math.max(0, children.length - 1);
}

export function familyWidth(family: Family): number {
  const cached = widths.get(family);
  if (cached !== undefined) return cached;
  const width = Math.max(rowWidth(family), childrenWidth(family));
  widths.set(family, width);
  return width;
}

function placeRow(ctx: LayoutContext, family: Family, left: number, gen: number): void {
  let cursor = left + (familyWidth(family) - rowWidth(family)) / 2;
  placePerson(ctx, family.personId, cursor + CARD_WIDTH / 2, gen);
  cursor += CARD_WIDTH;
  for (const { union, partnerId } of family.groups) {
    if (!union) continue;
    cursor += NODE_GAP;
    placeUnion(ctx, union.id, cursor + UNION_WIDTH / 2, gen);
    cursor += UNION_WIDTH;
    if (!partnerId) continue;
    cursor += NODE_GAP;
    placePerson(ctx, partnerId, cursor + CARD_WIDTH / 2, gen);
    cursor += CARD_WIDTH;
  }
}

/** Places the block with its left edge at `left` and its row at generation `gen`. */
export function placeFamily(ctx: LayoutContext, family: Family, left: number, gen: number) {
  placeRow(ctx, family, left, gen);
  let childLeft = left + (familyWidth(family) - childrenWidth(family)) / 2;
  for (const child of childFamilies(family)) {
    placeFamily(ctx, child, childLeft, gen + 1);
    childLeft += familyWidth(child) + FAMILY_GAP;
  }
}
