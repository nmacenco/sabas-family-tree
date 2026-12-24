// src/lib/partnerships/queries.ts
// Data access for partnerships. Reads ignore soft-deleted unions and persons.
// persons/queries.ts imports this module; never import it back.
import { and, asc, eq, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { partnerships, persons } from "@/db/schema";
import { personListColumns } from "@/lib/persons/list-columns";
import { lockPersons, type LockedPerson } from "@/lib/persons/lock-persons";
import { lockTreeWrites, type Transaction } from "@/lib/tree-lock";
import type { PartnerRow, PartnershipRow } from "./dto";
import {
  PartnershipDuplicateError,
  PartnershipNotFoundError,
  PartnershipRuleError,
} from "./errors";
import {
  checkPartnershipRules,
  findLifeConflict,
  toCanonicalPair,
  type UnionFields,
} from "./rules";
import { PARTNERSHIP_VALIDATION } from "./validation-keys";
import type { CreatePartnershipInput, UpdatePartnershipInput } from "./validators";

const isActive = isNull(partnerships.deletedAt);

function involves(personId: string) {
  return or(eq(partnerships.personAId, personId), eq(partnerships.personBId, personId));
}

/** Active unions of a person, each with the person at its other end. */
function selectPartners(personId: string, partnershipId?: string): Promise<PartnerRow[]> {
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
    .where(
      and(
        isActive,
        isNull(persons.deletedAt),
        partnershipId ? eq(partnerships.id, partnershipId) : undefined,
      ),
    )
    .orderBy(asc(partnerships.startDate), asc(persons.familyName), asc(persons.id));
}

/** Not paginated: the partners of one person are a handful of rows. Unknown starts go last. */
export function getPartnerships(personId: string): Promise<PartnerRow[]> {
  return selectPartners(personId);
}

/** One active union, only if `personId` is one of its members; null otherwise. */
export async function getPartnershipOfPerson(
  partnershipId: string,
  personId: string,
): Promise<PartnerRow | null> {
  const [row] = await selectPartners(personId, partnershipId);
  return row ?? null;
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
      throw new PartnershipRuleError([
        { path: [conflict.field], message: PARTNERSHIP_VALIDATION[conflict.kind] },
      ]);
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

/** Locks the active union, validates it merged with the patch and applies the patch. */
export async function updatePartnership(
  id: string,
  patch: UpdatePartnershipInput,
): Promise<PartnershipRow> {
  return db.transaction(async (tx) => {
    // Tree lock before any row lock, in the same order as every other tree write.
    await lockTreeWrites(tx);
    const [current] = await tx
      .select()
      .from(partnerships)
      .where(and(eq(partnerships.id, id), isActive))
      .for("update");
    if (!current) throw new PartnershipNotFoundError(id);
    if (Object.keys(patch).length === 0) return current;

    const merged = { ...current, ...patch };
    const issues = checkPartnershipRules(merged);
    if (issues.length > 0) throw new PartnershipRuleError(issues);
    assertWithinLives(merged, await lockPersons(tx, [current.personAId, current.personBId]));

    const [updated] = await tx
      .update(partnerships)
      .set(patch)
      .where(eq(partnerships.id, id))
      .returning();
    if (!updated) throw new PartnershipNotFoundError(id);
    return updated;
  });
}

/** Needs no tree lock: removing a union cannot break any rule. */
export async function softDeletePartnership(id: string): Promise<void> {
  const [row] = await db
    .update(partnerships)
    .set({ deletedAt: sql`now()` })
    .where(and(eq(partnerships.id, id), isActive))
    .returning({ id: partnerships.id });
  if (!row) throw new PartnershipNotFoundError(id);
}
