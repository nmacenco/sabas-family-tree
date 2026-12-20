// src/lib/persons/dto.ts
// Single serialization point for persons. When access without a session exists, hiding dates
// and places of living persons is added here (docs/decisions/2026-12-08-access-and-living-persons-privacy.md).
import type { persons } from "@/db/schema";
import { formatPartialYear } from "@/lib/partial-date";
import { getDisplayName } from "./display-name";

export type PersonRow = typeof persons.$inferSelect;

/** Person as exposed to clients: no authorship nor lifecycle internals. */
export type PersonDto = Omit<PersonRow, "ownerId" | "deletedAt">;

/** Columns selected by the list query. */
export type PersonListRow = Pick<
  PersonRow,
  | "id"
  | "givenName"
  | "familyName"
  | "nameStatus"
  | "birthDate"
  | "birthDatePrecision"
  | "deathDate"
  | "deathDatePrecision"
  | "inTree"
>;

/** Minimal props for one row of the person list. */
export type PersonListItem = {
  id: string;
  name: string | null;
  isDoubtful: boolean;
  birthYear: string | null;
  deathYear: string | null;
  inTree: boolean;
};

export function toPersonDto(row: PersonRow): PersonDto {
  const { ownerId: _ownerId, deletedAt: _deletedAt, ...dto } = row;
  return dto;
}

export function toPersonListItem(row: PersonListRow): PersonListItem {
  return {
    id: row.id,
    ...getDisplayName(row),
    birthYear: formatPartialYear({ date: row.birthDate, precision: row.birthDatePrecision }),
    deathYear: formatPartialYear({ date: row.deathDate, precision: row.deathDatePrecision }),
    inTree: row.inTree,
  };
}
