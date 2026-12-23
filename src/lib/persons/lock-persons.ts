// src/lib/persons/lock-persons.ts
// Row locks for writes that link two persons: neither can be deleted or edited until the
// transaction ends. Callers take the tree lock first (src/lib/tree-lock.ts).
import { and, asc, inArray, isNull } from "drizzle-orm";
import { persons } from "@/db/schema";
import type { PartialDate } from "@/lib/partial-date";
import type { Transaction } from "@/lib/tree-lock";
import { PersonNotFoundError } from "./errors";

export type LockedPerson = { id: string; birth: PartialDate; death: PartialDate };

/**
 * Locks both active persons in id order, so concurrent writes lock in the same order, and
 * returns them in the order given. Throws PersonNotFoundError for a missing one.
 */
export async function lockPersons(
  tx: Transaction,
  [firstId, secondId]: readonly [string, string],
): Promise<[LockedPerson, LockedPerson]> {
  const rows = await tx
    .select({
      id: persons.id,
      birthDate: persons.birthDate,
      birthDatePrecision: persons.birthDatePrecision,
      deathDate: persons.deathDate,
      deathDatePrecision: persons.deathDatePrecision,
    })
    .from(persons)
    .where(and(inArray(persons.id, [firstId, secondId]), isNull(persons.deletedAt)))
    .orderBy(asc(persons.id))
    .for("update");
  const toLocked = (id: string): LockedPerson => {
    const row = rows.find((candidate) => candidate.id === id);
    if (!row) throw new PersonNotFoundError(id);
    return {
      id,
      birth: { date: row.birthDate, precision: row.birthDatePrecision },
      death: { date: row.deathDate, precision: row.deathDatePrecision },
    };
  };
  return [toLocked(firstId), toLocked(secondId)];
}
