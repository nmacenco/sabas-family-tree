// src/lib/persons/rules.ts
// Cross-field rules of a person. They run on create and, for PATCH, on the current record
// merged with the patch (docs/features/persons.md > Reglas de negocio).
import type { DatePrecision, NameStatus } from "@/db/schema/enums";
import {
  endsBeforeStart,
  isValidIsoDate,
  isYearOnlyDate,
  type PartialDate,
} from "@/lib/partial-date";
import { VALIDATION } from "./validation-keys";

/** Same shape as a Zod issue, so the edge and the form handle both alike. */
export type RuleIssue = { path: string[]; message: string };

export type PersonRulesInput = {
  givenName?: string | null;
  familyName?: string | null;
  nameStatus?: NameStatus;
  birthDate?: string | null;
  birthDatePrecision?: DatePrecision;
  deathDate?: string | null;
  deathDatePrecision?: DatePrecision;
};

function checkKnownName(input: PersonRulesInput): RuleIssue[] {
  const isKnown = (input.nameStatus ?? "known") === "known";
  if (!isKnown || input.givenName || input.familyName) return [];
  return [{ path: ["givenName"], message: VALIDATION.knownNameRequired }];
}

/** Issue of a partial date against its precision (i18n key), or null when it is valid. */
export function partialDateIssue({ date, precision }: PartialDate): string | null {
  if (precision === "unknown") return date === null ? null : VALIDATION.dateNotAllowed;
  if (date === null) return VALIDATION.dateRequired;
  if (precision === "exact") return isValidIsoDate(date) ? null : VALIDATION.invalidDate;
  return isYearOnlyDate(date) ? null : VALIDATION.invalidYear;
}

/** Validates the birth and death partial dates and their order. */
function checkLifeDates(input: PersonRulesInput): RuleIssue[] {
  const birth: PartialDate = {
    date: input.birthDate ?? null,
    precision: input.birthDatePrecision ?? "unknown",
  };
  const death: PartialDate = {
    date: input.deathDate ?? null,
    precision: input.deathDatePrecision ?? "unknown",
  };
  const birthIssue = partialDateIssue(birth);
  const deathIssue = partialDateIssue(death);
  const issues: RuleIssue[] = [];
  if (birthIssue) issues.push({ path: ["birthDate"], message: birthIssue });
  if (deathIssue) issues.push({ path: ["deathDate"], message: deathIssue });
  if (issues.length === 0 && endsBeforeStart(birth, death)) {
    issues.push({ path: ["deathDate"], message: VALIDATION.deathBeforeBirth });
  }
  return issues;
}

export function checkPersonRules(input: PersonRulesInput): RuleIssue[] {
  return [...checkKnownName(input), ...checkLifeDates(input)];
}
