// src/lib/parent-child/rules.ts
// Pure integrity rules of the tree (docs/features/parent-child.md > Reglas de negocio).
import type { ParentChildKind } from "@/db/schema/enums";
import { partialDateYear, type PartialDate } from "@/lib/partial-date";
import { LINK_VALIDATION, type LinkValidationKey } from "./validation-keys";

export const MAX_BIOLOGICAL_PARENTS = 2;

export type ParentEdge = { childId: string; parentId: string };
export type ParentLink = ParentEdge & { kind: ParentChildKind };

/** True when the child is already an ancestor of the parent, through links of any kind. */
export function createsCycle(edges: readonly ParentEdge[], link: ParentEdge): boolean {
  const parentsByChild = new Map<string, string[]>();
  for (const { childId, parentId } of edges) {
    parentsByChild.set(childId, [...(parentsByChild.get(childId) ?? []), parentId]);
  }
  const visited = new Set<string>();
  const pending = [link.parentId];
  for (let id = pending.pop(); id !== undefined; id = pending.pop()) {
    if (id === link.childId) return true;
    if (visited.has(id)) continue;
    visited.add(id);
    pending.push(...(parentsByChild.get(id) ?? []));
  }
  return false;
}

/**
 * True when a biological parent was not born in an earlier year than the child. Approximate
 * years count; an unknown date never conflicts.
 */
export function hasBirthOrderConflict(parent: PartialDate, child: PartialDate): boolean {
  const parentYear = partialDateYear(parent.date);
  const childYear = partialDateYear(child.date);
  if (parentYear === null || childYear === null) return false;
  return parentYear >= childYear;
}

export function isDuplicateLink(links: readonly ParentEdge[], link: ParentEdge): boolean {
  return links.some(
    ({ childId, parentId }) => childId === link.childId && parentId === link.parentId,
  );
}

type LinkRulesInput = {
  link: ParentLink;
  /** Every active link of the tree. */
  links: readonly ParentLink[];
  parentBirth: PartialDate;
  childBirth: PartialDate;
};

/** First broken rule of a new link, or null when it is valid. */
export function checkLinkRules(input: LinkRulesInput): LinkValidationKey | null {
  const { link, links, parentBirth, childBirth } = input;
  if (link.kind === "biological") {
    const biologicalParents = links.filter(
      ({ childId, kind }) => childId === link.childId && kind === "biological",
    );
    if (biologicalParents.length >= MAX_BIOLOGICAL_PARENTS) {
      return LINK_VALIDATION.tooManyBiologicalParents;
    }
    if (hasBirthOrderConflict(parentBirth, childBirth)) return LINK_VALIDATION.birthOrderConflict;
  }
  return createsCycle(links, link) ? LINK_VALIDATION.cycle : null;
}
