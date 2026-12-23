// src/lib/partial-date.ts
// Pure helpers for partial dates (docs/decisions/2026-12-08-partial-dates.md).
// Storage: `exact` keeps the full date; `year` and `approx` keep YYYY-01-01; `unknown` keeps null.
import type { DatePrecision } from "@/db/schema/enums";

export type PartialDate = { date: string | null; precision: DatePrecision };

/** Form state of a partial date: `value` is a YYYY-MM-DD date for `exact`, a year otherwise. */
export type PartialDateFormValue = { precision: DatePrecision; value: string };

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const YEAR_ONLY_DATE = /^\d{4}-01-01$/;
const YEAR_INPUT = /^\d{1,4}$/;

/** True for a real calendar date written as YYYY-MM-DD (rejects 2023-02-30). */
export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  if (year === undefined || month === undefined || day === undefined) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/** True when `value` is how a `year`/`approx` date is stored: YYYY-01-01. */
export function isYearOnlyDate(value: string): boolean {
  return value !== "0000-01-01" && YEAR_ONLY_DATE.test(value);
}

/** Year of a stored YYYY-MM-DD date, or null. */
export function partialDateYear(date: string | null): number | null {
  if (date === null) return null;
  const match = ISO_DATE.exec(date);
  return match ? Number(match[1]) : null;
}

/** Short label for lists: "1950", "~1950" for approx, null when unknown. */
export function formatPartialYear({ date, precision }: PartialDate): string | null {
  const year = partialDateYear(date);
  if (precision === "unknown" || year === null) return null;
  return precision === "approx" ? `~${year}` : String(year);
}

/** Stored partial date → form state. */
export function toPartialDateFormValue({ date, precision }: PartialDate): PartialDateFormValue {
  if (precision === "unknown" || date === null) return { precision, value: "" };
  if (precision === "exact") return { precision, value: date };
  return { precision, value: String(partialDateYear(date) ?? "") };
}

/**
 * Form state → stored partial date. An invalid year is passed through unchanged so the
 * validator reports it next to the field instead of silently dropping it.
 */
export function fromPartialDateFormValue({ precision, value }: PartialDateFormValue): PartialDate {
  const trimmed = value.trim();
  if (precision === "unknown") return { precision, date: null };
  if (trimmed === "") return { precision, date: null };
  if (precision === "exact") return { precision, date: trimmed };
  if (!YEAR_INPUT.test(trimmed)) return { precision, date: trimmed };
  return { precision, date: `${trimmed.padStart(4, "0")}-01-01` };
}

/**
 * True when `end` is certainly before `start`. Compares full dates when both are exact and
 * years otherwise; unknown dates never conflict.
 */
export function endsBeforeStart(start: PartialDate, end: PartialDate): boolean {
  if (start.date === null || end.date === null) return false;
  if (start.precision === "exact" && end.precision === "exact") return end.date < start.date;
  const startYear = partialDateYear(start.date);
  const endYear = partialDateYear(end.date);
  if (startYear === null || endYear === null) return false;
  return endYear < startYear;
}
