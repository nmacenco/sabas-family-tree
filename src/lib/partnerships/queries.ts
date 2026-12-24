// src/lib/partnerships/queries.ts
// Data access for partnerships. Reads ignore soft-deleted unions and persons.
// persons/queries.ts imports this module; never import it back.
import { and, asc, eq, isNull, or } from "drizzle-orm";
import { db } from "@/db/client";
import { partnerships, persons } from "@/db/schema";
import { personListColumns } from "@/lib/persons/list-columns";
import { lockPersons, type LockedPerson } from "@/lib/persons/lock-persons";
import { lockTreeWrites, type Transaction } from "@/lib/tree-lock";
import type { PartnerRow, PartnershipRow } from "./dto";
import { PartnershipDuplicateError, PartnershipRuleError } from "./errors";
import { findLifeConflict, toCanonicalPair, type UnionFields } from "./rules";
import { PARTNERSHIP_VALIDATION } from "./validation-keys";
import type { CreatePartnershipInput } from "./validators";

const isActive = isNull(partnerships.deletedAt);

function involves(personId: string) {
  return or(eq(partnerships.personAId, personId), eq(partnerships.personBId, personId));
}

/** Not paginated: the partners of one person are a handful of rows. Unknown starts go last. */
export function getPartnerships(personId: string): Promise<PartnerRow[]> {
  // The joined person is whichever member is not `personId`.
  const partnerJoin = or(
    and(eq(partnerships.personAId, personId), eq(persons.id, partnerships.personBId)),
    and(eq(partnerships.personBId, personId), eq(persons.id, partnerships.personAId)),
  );
  return db
    .select({
      partnershipId: partnerships.id,
      startDate: partnerships.startDate,
      startDatePrecision: partnerships.startDatePrecision,
      startDateNote: partnerships.startDateNote,
      hasEnded: partnerships.hasEnded,
      endDate: partnerships.endDate,
      endDatePrecision: partnerships.endDatePrecision,
      endDateNote: partnerships.endDateNote,
      person: personListColumns,
    })
    .from(partnerships)
    .innerJoin(persons, partnerJoin)
    .where(and(isActive, isNull(persons.deletedAt)))
    .orderBy(asc(partnerships.startDate), asc(persons.familyName), asc(persons.id));
}

/** Dates of the active unions of a person, to check a change of its life dates. */
export function getPartnershipPeriods(tx: Transaction, personId: string) {
  return tx
    .select({
      startDate: partnerships.startDate,
      startDatePrecision: partnerships.startDatePrecision,
      endDate: partnerships.endDate,
      endDatePrecision: partnerships.endDatePrecision,
    })
    .from(partnerships)
    .where(and(isActive, involves(personId)));
}

/** Throws a PartnershipRuleError when the union falls outside the life of a member. */
function assertWithinLives(union: UnionFields, members: readonly LockedPerson[]): void {
  for (const member of members) {
    const conflict = findLifeConflict(union, member);
    if (conflict) {
      throw new PartnershipRuleError({
        path: [conflict.field],
        message: PARTNERSHIP_VALIDATION[conflict.kind],
      });
    }
  }
}

export async function createPartnership(
  input: CreatePartnershipInput,
  ownerId: string,
): Promise<PartnershipRow> {
  const { personAId: _a, personBId: _b, ...union } = input;
  const pair = toCanonicalPair(input.personAId, input.personBId);
  return db.transaction(async (tx) => {
    await lockTreeWrites(tx);
    const members = await lockPersons(tx, [pair.personAId, pair.personBId]);

    const [existing] = await tx
      .select({ id: partnerships.id })
      .from(partnerships)
      .where(
        and(
          isActive,
          eq(partnerships.personAId, pair.personAId),
          eq(partnerships.personBId, pair.personBId),
        ),
      )
      .limit(1);
    if (existing) throw new PartnershipDuplicateError();
    assertWithinLives(union, members);

    const [row] = await tx
      .insert(partnerships)
      .values({ ...union, ...pair, ownerId })
      .returning();
    if (!row) throw new Error("Insert into partnerships returned no row");
    return row;
  });
}
