// src/lib/parent-child/dto.ts
// Serialization of parent_child links: no authorship nor lifecycle internals.
import type { parentChild } from "@/db/schema";
import { toPersonListItem, type PersonListItem, type PersonListRow } from "@/lib/persons/dto";

export type ParentChildRow = typeof parentChild.$inferSelect;
export type ParentChildDto = Omit<ParentChildRow, "ownerId" | "deletedAt">;

/** A link plus the person at its other end. */
export type RelativeRow = Pick<ParentChildRow, "kind"> & { linkId: string; person: PersonListRow };

export type RelativeItem = Pick<ParentChildRow, "kind"> & {
  linkId: string;
  person: PersonListItem;
};

export function toParentChildDto(row: ParentChildRow): ParentChildDto {
  const { ownerId: _ownerId, deletedAt: _deletedAt, ...dto } = row;
  return dto;
}

export function toRelativeItem({ linkId, kind, person }: RelativeRow): RelativeItem {
  return { linkId, kind, person: toPersonListItem(person) };
}

/** "full" when both share the same set of active parents; "half" otherwise. */
export type SiblingKind = "full" | "half";

/** One active parent link of a sibling candidate. */
export type SiblingParentRow = { person: PersonListRow; parentId: string };

export type SiblingRow = { person: PersonListRow; kind: SiblingKind; sharedParentIds: string[] };

export type SiblingItem = { person: PersonListItem; kind: SiblingKind; sharedParentIds: string[] };

export function toSiblingItem({ person, kind, sharedParentIds }: SiblingRow): SiblingItem {
  return { person: toPersonListItem(person), kind, sharedParentIds };
}
