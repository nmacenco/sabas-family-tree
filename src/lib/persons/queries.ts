// src/lib/persons/queries.ts
// Data access for persons. Every read filters `deleted_at IS NULL`.
import { and, asc, count, eq, ilike, isNull, notInArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db/client";
import { parentChild, partnerships, persons } from "@/db/schema";
import { getBiologicalRelativeBirths } from "@/lib/parent-child/queries";
import { hasBirthOrderConflict } from "@/lib/parent-child/rules";
import { getPartnershipPeriods } from "@/lib/partnerships/queries";
import { findLifeConflict } from "@/lib/partnerships/rules";
import { lockTreeWrites, type Transaction } from "@/lib/tree-lock";
import { PersonHasRelationshipsError, PersonNotFoundError, PersonValidationError } from "./errors";
import type { PersonListRow, PersonRow } from "./dto";
import { personListColumns } from "./list-columns";
import { escapeLikePattern, type ListPersonsQuery } from "./list-query";
import { checkPersonRules } from "./rules";
import { VALIDATION } from "./validation-keys";
import type { CreatePersonInput, UpdatePersonInput } from "./validators";

const isActive = isNull(persons.deletedAt);

type ListPersonsFilter = Pick<ListPersonsQuery, "q"> & {
  /** Absent: both tree members and external spouses. */
  inTree?: boolean;
  excludeIds?: readonly string[];
};

export type ListPersonsParams = ListPersonsFilter & { limit: number; offset: number };

function listFilter({ q, inTree, excludeIds = [] }: ListPersonsFilter): SQL | undefined {
  // Searching the joined name lets "Ana García" match across both columns.
  const fullName = sql`concat_ws(' ', ${persons.givenName}, ${persons.familyName})`;
  const search = q ? ilike(fullName, `%${escapeLikePattern(q)}%`) : undefined;
  const membership = inTree === undefined ? undefined : eq(persons.inTree, inTree);
  const exclusion = excludeIds.length > 0 ? notInArray(persons.id, [...excludeIds]) : undefined;
  return and(isActive, membership, exclusion, search);
}

export async function listPersons(
  params: ListPersonsParams,
): Promise<{ items: PersonListRow[]; total: number }> {
  const where = listFilter(params);
  // Postgres sorts NULLs last in ascending order, as the feature requires.
  const [items, totals] = await Promise.all([
    db
      .select(personListColumns)
      .from(persons)
      .where(where)
      .orderBy(asc(persons.familyName), asc(persons.givenName), asc(persons.id))
      .limit(params.limit)
      .offset(params.offset),
    db.select({ total: count() }).from(persons).where(where),
  ]);
  return { items, total: totals[0]?.total ?? 0 };
}

export async function getPerson(id: string): Promise<PersonRow | null> {
  const [row] = await db
    .select()
    .from(persons)
    .where(and(eq(persons.id, id), isActive))
    .limit(1);
  return row ?? null;
}

export async function createPerson(input: CreatePersonInput, ownerId: string): Promise<PersonRow> {
  const [row] = await db
    .insert(persons)
    .values({ ...input, ownerId })
    .returning();
  if (!row) throw new Error("Insert into persons returned no row");
  return row;
}

/** A new birth date must keep biological parents older than their children. */
async function assertBirthOrder(
  tx: Transaction,
  person: Pick<PersonRow, "id" | "birthDate" | "birthDatePrecision">,
): Promise<void> {
  const birth = { date: person.birthDate, precision: person.birthDatePrecision };
  const { parents, children } = await getBiologicalRelativeBirths(tx, person.id);
  const hasConflict =
    parents.some((parent) => hasBirthOrderConflict(parent, birth)) ||
    children.some((child) => hasBirthOrderConflict(birth, child));
  if (hasConflict) {
    throw new PersonValidationError([
      { path: ["birthDate"], message: VALIDATION.birthOrderConflict },
    ]);
  }
}

type LifeDates = Pick<
  PersonRow,
  "id" | "birthDate" | "birthDatePrecision" | "deathDate" | "deathDatePrecision"
>;

/** New life dates must keep every active union of the person within its life. */
async function assertPartnershipsWithinLife(tx: Transaction, person: LifeDates): Promise<void> {
  const life = {
    birth: { date: person.birthDate, precision: person.birthDatePrecision },
    death: { date: person.deathDate, precision: person.deathDatePrecision },
  };
  const periods = await getPartnershipPeriods(tx, person.id);
  const conflict = periods.map((period) => findLifeConflict(period, life)).find(Boolean);
  if (!conflict) return;
  throw new PersonValidationError([
    conflict.kind === "beforeBirth"
      ? { path: ["birthDate"], message: VALIDATION.partnershipBeforeBirth }
      : { path: ["deathDate"], message: VALIDATION.partnershipAfterDeath },
  ]);
}

/** Locks the active row, validates the merged record and applies the patch. */
export async function updatePerson(id: string, patch: UpdatePersonInput): Promise<PersonRow> {
  const touchesBirth = "birthDate" in patch || "birthDatePrecision" in patch;
  const touchesDeath = "deathDate" in patch || "deathDatePrecision" in patch;
  const touchesLifeDates = touchesBirth || touchesDeath;
  return db.transaction(async (tx) => {
    // Before the row lock, in the same order as the link and partnership writes, to avoid deadlocks.
    if (touchesLifeDates) await lockTreeWrites(tx);
    const [current] = await tx
      .select()
      .from(persons)
      .where(and(eq(persons.id, id), isActive))
      .for("update");
    if (!current) throw new PersonNotFoundError(id);

    const merged = { ...current, ...patch };
    const issues = checkPersonRules(merged);
    if (issues.length > 0) throw new PersonValidationError(issues);
    if (touchesBirth) await assertBirthOrder(tx, merged);
    if (touchesLifeDates) await assertPartnershipsWithinLife(tx, merged);
    if (Object.keys(patch).length === 0) return current;

    const [updated] = await tx.update(persons).set(patch).where(eq(persons.id, id)).returning();
    if (!updated) throw new PersonNotFoundError(id);
    return updated;
  });
}

/** Soft delete, blocked while active links reference the person (409 HAS_RELATIONSHIPS). */
export async function softDeletePerson(id: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select({ id: persons.id })
      .from(persons)
      .where(and(eq(persons.id, id), isActive))
      .for("update");
    if (!current) throw new PersonNotFoundError(id);

    const [link, partnership] = await Promise.all([
      tx
        .select({ id: parentChild.id })
        .from(parentChild)
        .where(
          and(
            isNull(parentChild.deletedAt),
            or(eq(parentChild.childId, id), eq(parentChild.parentId, id)),
          ),
        )
        .limit(1),
      tx
        .select({ id: partnerships.id })
        .from(partnerships)
        .where(
          and(
            isNull(partnerships.deletedAt),
            or(eq(partnerships.personAId, id), eq(partnerships.personBId, id)),
          ),
        )
        .limit(1),
    ]);
    if (link.length > 0 || partnership.length > 0) throw new PersonHasRelationshipsError(id);

    await tx
      .update(persons)
      .set({ deletedAt: sql`now()` })
      .where(eq(persons.id, id));
  });
}
