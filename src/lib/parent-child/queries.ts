// src/lib/parent-child/queries.ts
// Data access for parent_child. Reads ignore soft-deleted links and persons.
// persons/queries.ts imports this module; never import it back.
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { parentChild, persons } from "@/db/schema";
import type { ParentChildKind } from "@/db/schema/enums";
import type { PartialDate } from "@/lib/partial-date";
import type { PersonListRow } from "@/lib/persons/dto";
import { PersonNotFoundError } from "@/lib/persons/errors";
import { personListColumns } from "@/lib/persons/list-columns";
import { lockTreeWrites, type Transaction } from "@/lib/tree-lock";
import type { ParentChildRow, RelativeRow } from "./dto";
import {
  ParentChildDuplicateError,
  ParentChildNotFoundError,
  ParentChildRuleError,
} from "./errors";
import type { RelativeRole } from "./role";
import { checkLinkRules, isDuplicateLink } from "./rules";
import type { CreateParentChildInput } from "./validators";

type Relatives<T> = { parents: T[]; children: T[] };

type RelativesFilter = { personId: string; role: RelativeRole; kind?: ParentChildKind };

function selectRelatives(
  executor: Pick<Transaction, "select">,
  { personId, role, kind }: RelativesFilter,
): Promise<RelativeRow[]> {
  const [ownColumn, relativeColumn] =
    role === "parent"
      ? [parentChild.childId, parentChild.parentId]
      : [parentChild.parentId, parentChild.childId];
  return executor
    .select({ linkId: parentChild.id, kind: parentChild.kind, person: personListColumns })
    .from(parentChild)
    .innerJoin(persons, eq(persons.id, relativeColumn))
    .where(
      and(
        eq(ownColumn, personId),
        isNull(parentChild.deletedAt),
        isNull(persons.deletedAt),
        kind ? eq(parentChild.kind, kind) : undefined,
      ),
    )
    .orderBy(
      asc(persons.birthDate),
      asc(persons.familyName),
      asc(persons.givenName),
      asc(persons.id),
    );
}

/** Not paginated: the parents and children of one person are a handful of rows. */
export async function getRelatives(personId: string): Promise<Relatives<RelativeRow>> {
  const [parents, children] = await Promise.all([
    selectRelatives(db, { personId, role: "parent" }),
    selectRelatives(db, { personId, role: "child" }),
  ]);
  return { parents, children };
}

function toBirth(person: Pick<PersonListRow, "birthDate" | "birthDatePrecision">): PartialDate {
  return { date: person.birthDate, precision: person.birthDatePrecision };
}

export async function getBiologicalRelativeBirths(
  tx: Transaction,
  personId: string,
): Promise<Relatives<PartialDate>> {
  const kind = "biological";
  const [parents, children] = await Promise.all([
    selectRelatives(tx, { personId, role: "parent", kind }),
    selectRelatives(tx, { personId, role: "child", kind }),
  ]);
  return {
    parents: parents.map(({ person }) => toBirth(person)),
    children: children.map(({ person }) => toBirth(person)),
  };
}

/** Locks both active persons, so neither can be deleted or edited while they are linked. */
async function lockPersons(tx: Transaction, { childId, parentId }: CreateParentChildInput) {
  const rows = await tx
    .select({
      id: persons.id,
      birthDate: persons.birthDate,
      birthDatePrecision: persons.birthDatePrecision,
    })
    .from(persons)
    .where(and(inArray(persons.id, [childId, parentId]), isNull(persons.deletedAt)))
    .orderBy(asc(persons.id))
    .for("update");
  const child = rows.find(({ id }) => id === childId);
  const parent = rows.find(({ id }) => id === parentId);
  if (!child) throw new PersonNotFoundError(childId);
  if (!parent) throw new PersonNotFoundError(parentId);
  return { child, parent };
}

export async function createParentChild(
  link: CreateParentChildInput,
  ownerId: string,
): Promise<ParentChildRow> {
  return db.transaction(async (tx) => {
    await lockTreeWrites(tx);
    const { child, parent } = await lockPersons(tx, link);

    // The whole tree in one read: detecting a cycle needs every ancestor of the parent.
    const links = await tx
      .select({
        childId: parentChild.childId,
        parentId: parentChild.parentId,
        kind: parentChild.kind,
      })
      .from(parentChild)
      .where(isNull(parentChild.deletedAt));
    if (isDuplicateLink(links, link)) throw new ParentChildDuplicateError();
    const brokenRule = checkLinkRules({
      link,
      links,
      parentBirth: toBirth(parent),
      childBirth: toBirth(child),
    });
    if (brokenRule) throw new ParentChildRuleError(brokenRule);

    const [row] = await tx
      .insert(parentChild)
      .values({ ...link, ownerId })
      .returning();
    if (!row) throw new Error("Insert into parent_child returned no row");
    return row;
  });
}

/** Needs no tree lock: removing a link cannot break any rule. */
export async function softDeleteParentChild(id: string): Promise<void> {
  const [row] = await db
    .update(parentChild)
    .set({ deletedAt: sql`now()` })
    .where(and(eq(parentChild.id, id), isNull(parentChild.deletedAt)))
    .returning({ id: parentChild.id });
  if (!row) throw new ParentChildNotFoundError(id);
}
