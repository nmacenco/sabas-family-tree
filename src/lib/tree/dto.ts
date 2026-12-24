// src/lib/tree/dto.ts
// Serialization of the persons drawn in the tree: list props plus the panel details.
import type { PartialDate } from "@/lib/partial-date";
import {
  toPersonListItem,
  type PersonListItem,
  type PersonListRow,
  type PersonRow,
} from "@/lib/persons/dto";

export type TreePersonRow = PersonListRow &
  Pick<PersonRow, "birthDateNote" | "birthPlace" | "deathDateNote" | "deathPlace">;

/** Shown in the card's panel. Never includes `notes` nor authorship. */
export type TreePersonDetails = {
  birth: PartialDate;
  birthNote: string | null;
  birthPlace: string | null;
  death: PartialDate;
  deathNote: string | null;
  deathPlace: string | null;
};

export type TreePersonItem = PersonListItem & {
  details: TreePersonDetails;
  /** Active children, so the card only offers an expansion that shows something. */
  childCount: number;
};

export function toTreePersonItem(row: TreePersonRow, childCount: number): TreePersonItem {
  return {
    ...toPersonListItem(row),
    details: {
      birth: { date: row.birthDate, precision: row.birthDatePrecision },
      birthNote: row.birthDateNote,
      birthPlace: row.birthPlace,
      death: { date: row.deathDate, precision: row.deathDatePrecision },
      deathNote: row.deathDateNote,
      deathPlace: row.deathPlace,
    },
    childCount,
  };
}
