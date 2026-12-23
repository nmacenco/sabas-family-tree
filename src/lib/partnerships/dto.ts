// src/lib/partnerships/dto.ts
// Serialization of partnerships: no authorship nor lifecycle internals.
import type { partnerships } from "@/db/schema";
import type { PartialDate } from "@/lib/partial-date";
import { toPersonListItem, type PersonListItem, type PersonListRow } from "@/lib/persons/dto";

export type PartnershipRow = typeof partnerships.$inferSelect;
export type PartnershipDto = Omit<PartnershipRow, "ownerId" | "deletedAt">;

type UnionColumns = Pick<
  PartnershipRow,
  | "startDate"
  | "startDatePrecision"
  | "startDateNote"
  | "hasEnded"
  | "endDate"
  | "endDatePrecision"
  | "endDateNote"
>;

/** A union plus the person at its other end. */
export type PartnerRow = UnionColumns & { partnershipId: string; person: PersonListRow };

export type PartnerItem = {
  partnershipId: string;
  partner: PersonListItem;
  start: PartialDate;
  startNote: string | null;
  hasEnded: boolean;
  end: PartialDate;
  endNote: string | null;
};

export function toPartnershipDto(row: PartnershipRow): PartnershipDto {
  const { ownerId: _ownerId, deletedAt: _deletedAt, ...dto } = row;
  return dto;
}

export function toPartnerItem(row: PartnerRow): PartnerItem {
  return {
    partnershipId: row.partnershipId,
    partner: toPersonListItem(row.person),
    start: { date: row.startDate, precision: row.startDatePrecision },
    startNote: row.startDateNote,
    hasEnded: row.hasEnded,
    end: { date: row.endDate, precision: row.endDatePrecision },
    endNote: row.endDateNote,
  };
}
