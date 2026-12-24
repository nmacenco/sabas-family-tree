// src/lib/parent-child/siblings.ts
// Pure derivation of siblings: persons sharing at least one active parent, of any link kind.
import type { PersonListRow } from "@/lib/persons/dto";
import type { SiblingParentRow, SiblingRow } from "./dto";

type Candidate = { person: PersonListRow; parentIds: Set<string> };

function groupByPerson(rows: readonly SiblingParentRow[]): Map<string, Candidate> {
  const byPerson = new Map<string, Candidate>();
  for (const { person, parentId } of rows) {
    const candidate = byPerson.get(person.id);
    if (candidate) candidate.parentIds.add(parentId);
    else byPerson.set(person.id, { person, parentIds: new Set([parentId]) });
  }
  return byPerson;
}

/**
 * Groups the parent links of the candidates (every active parent of each, in query order) and
 * keeps those sharing a parent with the person. With a single registered parent on both sides the
 * sets are equal, so the sibling counts as "full": the data cannot tell them apart.
 */
export function buildSiblings(
  ownParentIds: readonly string[],
  rows: readonly SiblingParentRow[],
): SiblingRow[] {
  const own = new Set(ownParentIds);
  const siblings: SiblingRow[] = [];
  for (const { person, parentIds } of groupByPerson(rows).values()) {
    const sharedParentIds = [...parentIds].filter((id) => own.has(id));
    if (sharedParentIds.length === 0) continue;
    const isFull = parentIds.size === own.size && sharedParentIds.length === own.size;
    siblings.push({ person, kind: isFull ? "full" : "half", sharedParentIds });
  }
  return siblings;
}
