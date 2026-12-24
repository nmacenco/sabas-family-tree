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
