// src/lib/tree/queries.ts
// Data access for the tree. Reads ignore soft-deleted persons, links and unions, and each
// call runs a fixed number of queries (one per generation), never one per person.
import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db/client";
import { parentChild, partnerships, persons } from "@/db/schema";
import { childCount, treePersonColumns } from "./columns";
import { toTreePersonItem, type TreePersonRow } from "./dto";
import {
  ANCESTOR_GENERATIONS,
  mergeGraphs,
  visibleIds,
  type TreeGraph,
  type TreeParentLink,
  type TreeUnion,
} from "./graph";
import { MAX_EXPANDED } from "./query";

type TreePersonWithCount = TreePersonRow & { childCount: number };

function selectTreePersons(ids: readonly string[]): Promise<TreePersonWithCount[]> {
  if (ids.length === 0) return Promise.resolve([]);
  return db
    .select({ ...treePersonColumns, childCount })
    .from(persons)
    .where(and(inArray(persons.id, [...ids]), isNull(persons.deletedAt)));
}

type LinkSide = "childId" | "parentId";

/** Active links whose `side` is one of `ids`, with both persons active. */
function selectParentLinks(side: LinkSide, ids: readonly string[]): Promise<TreeParentLink[]> {
  if (ids.length === 0) return Promise.resolve([]);
  const child = alias(persons, "child");
  const parent = alias(persons, "parent");
  return db
    .select({
      childId: parentChild.childId,
      parentId: parentChild.parentId,
      kind: parentChild.kind,
    })
    .from(parentChild)
    .innerJoin(child, eq(child.id, parentChild.childId))
    .innerJoin(parent, eq(parent.id, parentChild.parentId))
    .where(
      and(
        inArray(parentChild[side], [...ids]),
        isNull(parentChild.deletedAt),
        isNull(child.deletedAt),
        isNull(parent.deletedAt),
      ),
    );
}

/** Active unions with a member in `ids`, with both members active. */
function selectUnions(ids: readonly string[]): Promise<TreeUnion[]> {
  if (ids.length === 0) return Promise.resolve([]);
  const memberA = alias(persons, "member_a");
  const memberB = alias(persons, "member_b");
  return db
    .select({
      id: partnerships.id,
      personAId: partnerships.personAId,
      personBId: partnerships.personBId,
      startDate: partnerships.startDate,
      hasEnded: partnerships.hasEnded,
    })
    .from(partnerships)
    .innerJoin(memberA, eq(memberA.id, partnerships.personAId))
    .innerJoin(memberB, eq(memberB.id, partnerships.personBId))
    .where(
      and(
        or(inArray(partnerships.personAId, [...ids]), inArray(partnerships.personBId, [...ids])),
        isNull(partnerships.deletedAt),
        isNull(memberA.deletedAt),
        isNull(memberB.deletedAt),
      ),
    );
}

function unique(ids: Iterable<string>): string[] {
  return [...new Set(ids)];
}

function memberIds(unions: readonly TreeUnion[]): string[] {
  return unions.flatMap(({ personAId, personBId }) => [personAId, personBId]);
}

function toGraph(
  rows: readonly TreePersonWithCount[],
  parentLinks: TreeParentLink[],
  unions: TreeUnion[],
): TreeGraph {
  const items = rows.map(({ childCount: count, ...row }) => toTreePersonItem(row, count));
  return {
    persons: Object.fromEntries(items.map((item) => [item.id, item])),
    parentLinks,
    unions,
  };
}

/** One query per generation of ancestors, up to ANCESTOR_GENERATIONS. */
async function selectAncestorLinks(focusId: string): Promise<TreeParentLink[]> {
  const links: TreeParentLink[] = [];
  let generation = [focusId];
  for (let step = 0; step < ANCESTOR_GENERATIONS && generation.length > 0; step += 1) {
    const found = await selectParentLinks("childId", generation);
    links.push(...found);
    generation = unique(found.map(({ parentId }) => parentId));
  }
  return links;
}

/**
 * The initial view: the focus with its partners and two generations of ancestors, with
 * the unions among those ancestors. Null when the focus does not exist or was deleted.
 */
export async function getTreeView(focusId: string): Promise<TreeGraph | null> {
  const [focus] = await selectTreePersons([focusId]);
  if (!focus) return null;
  const links = await selectAncestorLinks(focusId);
  const ancestors = new Set(links.map(({ parentId }) => parentId));
  // Unions of ancestors with persons outside the view would expose them for nothing.
  const unions = (await selectUnions([focusId, ...ancestors])).filter(
    ({ personAId, personBId }) =>
      personAId === focusId ||
      personBId === focusId ||
      (ancestors.has(personAId) && ancestors.has(personBId)),
  );
  const others = unique([...ancestors, ...memberIds(unions)]).filter((id) => id !== focusId);
  const rows = await selectTreePersons(others);
  return toGraph([focus, ...rows], links, unions);
}

/**
 * One generation below `personIds`: their children, the other parents of those children,
 * their partners and the persons themselves.
 */
export async function getDescendantsStep(personIds: readonly string[]): Promise<TreeGraph> {
  const childLinks = await selectParentLinks("parentId", personIds);
  const childIds = unique(childLinks.map(({ childId }) => childId));
  const links = await selectParentLinks("childId", childIds);
  const unions = await selectUnions(personIds);
  const ids = unique([
    ...personIds,
    ...childIds,
    ...links.map(({ parentId }) => parentId),
    ...memberIds(unions),
  ]);
  const rows = await selectTreePersons(ids);
  return toGraph(rows, links, unions);
}

export type TreeState = { graph: TreeGraph; loadedIds: string[] };

/**
 * The initial view plus the descendants of the expanded persons of a shared URL, one batch
 * per generation. Expanded ids that are not visible or no longer exist are ignored.
 */
export async function getTreeState(
  focusId: string,
  expandedIds: readonly string[],
): Promise<TreeState | null> {
  let graph = await getTreeView(focusId);
  if (!graph) return null;
  const loaded = new Set<string>();
  for (let depth = 0; depth < MAX_EXPANDED; depth += 1) {
    const visible = visibleIds({ graph, focusId, expandedIds: [...loaded] });
    const pending = expandedIds.filter((id) => visible.has(id) && !loaded.has(id));
    if (pending.length === 0) break;
    graph = mergeGraphs(graph, await getDescendantsStep(pending));
    pending.forEach((id) => loaded.add(id));
  }
  return { graph, loadedIds: [...loaded] };
}
