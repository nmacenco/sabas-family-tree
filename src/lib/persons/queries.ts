// src/lib/persons/queries.ts
// Data access for persons. Every read filters `deleted_at IS NULL`.
import { and, asc, count, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db/client";
import { parentChild, partnerships, persons } from "@/db/schema";
import { PersonHasRelationshipsError, PersonNotFoundError, PersonValidationError } from "./errors";
import type { PersonListRow, PersonRow } from "./dto";
import { escapeLikePattern, type ListPersonsQuery } from "./list-query";
import { checkPersonRules } from "./rules";
import type { CreatePersonInput, UpdatePersonInput } from "./validators";

const isActive = isNull(persons.deletedAt);

const listColumns = {
  id: persons.id,
  givenName: persons.givenName,
  familyName: persons.familyName,
  nameStatus: persons.nameStatus,
  birthDate: persons.birthDate,
  birthDatePrecision: persons.birthDatePrecision,
  deathDate: persons.deathDate,
  deathDatePrecision: persons.deathDatePrecision,
  inTree: persons.inTree,
};

export type ListPersonsParams = ListPersonsQuery & { limit: number; offset: number };

function listFilter({ q, inTree }: ListPersonsQuery): SQL | undefined {
  // Searching the joined name lets "Ana García" match across both columns.
  const fullName = sql`concat_ws(' ', ${persons.givenName}, ${persons.familyName})`;
  const search = q ? ilike(fullName, `%${escapeLikePattern(q)}%`) : undefined;
  return and(isActive, eq(persons.inTree, inTree), search);
}

export async function listPersons(
  params: ListPersonsParams,
): Promise<{ items: PersonListRow[]; total: number }> {
  const where = listFilter(params);
  // Postgres sorts NULLs last in ascending order, as the feature requires.
  const [items, totals] = await Promise.all([
    db
      .select(listColumns)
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

/** Locks the active row, validates the merged record and applies the patch. */
export async function updatePerson(id: string, patch: UpdatePersonInput): Promise<PersonRow> {
  return db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(persons)
      .where(and(eq(persons.id, id), isActive))
      .for("update");
    if (!current) throw new PersonNotFoundError(id);

    const issues = checkPersonRules({ ...current, ...patch });
    if (issues.length > 0) throw new PersonValidationError(issues);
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
