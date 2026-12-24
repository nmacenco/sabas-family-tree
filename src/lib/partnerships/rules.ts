// src/lib/partnerships/rules.ts
// Pure rules of a union (docs/features/partnerships.md > Reglas al crear and
// docs/decisions/2026-12-24-partnership-pair-and-end.md).
import type { DatePrecision } from "@/db/schema/enums";
import { endsBeforeStart, type PartialDate } from "@/lib/partial-date";
import { partialDateIssue, type RuleIssue } from "@/lib/persons/rules";
import { PARTNERSHIP_VALIDATION } from "./validation-keys";

export type PersonPair = { personAId: string; personBId: string };

/** Union fields as stored or sent; absent values take the defaults. */
export type UnionFields = {
  startDate?: string | null;
  startDatePrecision?: DatePrecision;
  startDateNote?: string | null;
  hasEnded?: boolean;
  endDate?: string | null;
  endDatePrecision?: DatePrecision;
  endDateNote?: string | null;
};

export type Life = { birth: PartialDate; death: PartialDate };

export type LifeConflict = {
  field: "startDate" | "endDate";
  kind: "beforeBirth" | "afterDeath";
};

/** Smaller id first. `<` compares by code point, like the CHECK with COLLATE "C". */
export function toCanonicalPair(idA: string, idB: string): PersonPair {
  return idA < idB ? { personAId: idA, personBId: idB } : { personAId: idB, personBId: idA };
}

function unionStart(union: UnionFields): PartialDate {
  return { date: union.startDate ?? null, precision: union.startDatePrecision ?? "unknown" };
}

function unionEnd(union: UnionFields): PartialDate {
  return { date: union.endDate ?? null, precision: union.endDatePrecision ?? "unknown" };
}

function hasEndData(union: UnionFields): boolean {
  const end = unionEnd(union);
  return end.date !== null || end.precision !== "unknown" || Boolean(union.endDateNote);
}

function checkEnd(union: UnionFields): RuleIssue[] {
  if (!union.hasEnded && hasEndData(union)) {
    return [{ path: ["endDate"], message: PARTNERSHIP_VALIDATION.endNotAllowed }];
  }
  const issue = partialDateIssue(unionEnd(union));
  return issue ? [{ path: ["endDate"], message: issue }] : [];
}

/** Dates against their precision, end data only when ended, and the end not before the start. */
export function checkPartnershipRules(union: UnionFields): RuleIssue[] {
  const startIssue = partialDateIssue(unionStart(union));
  const issues: RuleIssue[] = startIssue ? [{ path: ["startDate"], message: startIssue }] : [];
  issues.push(...checkEnd(union));
  if (issues.length === 0 && endsBeforeStart(unionStart(union), unionEnd(union))) {
    issues.push({ path: ["endDate"], message: PARTNERSHIP_VALIDATION.endBeforeStart });
  }
  return issues;
}

/**
 * First date of the union that falls before the birth or after the death of a member. Same
 * comparison as endsBeforeStart: unknown dates never conflict and the same year is valid.
 */
export function findLifeConflict(union: UnionFields, { birth, death }: Life): LifeConflict | null {
  const dates = [
    { field: "startDate", date: unionStart(union) },
    { field: "endDate", date: unionEnd(union) },
  ] as const;
  for (const { field, date } of dates) {
    if (endsBeforeStart(birth, date)) return { field, kind: "beforeBirth" };
    if (endsBeforeStart(date, death)) return { field, kind: "afterDeath" };
  }
  return null;
}
