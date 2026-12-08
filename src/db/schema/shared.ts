// src/db/schema/shared.ts
// Shared helpers for feature tables. Not re-exported from index.ts.
import { sql, type SQL } from "drizzle-orm";

export const DATE_PRECISION = ["exact", "year", "approx", "unknown"] as const;

/** CHECK: `col IN ('a', 'b', ...)` for enums stored as text. Values are code constants only. */
export function inList(column: string, values: readonly string[]): SQL {
  return sql.raw(`${column} IN (${values.map((v) => `'${v}'`).join(", ")})`);
}

/**
 * CHECK for the partial-date rule: `precision = 'unknown'` if and only if `date IS NULL`.
 * Column names are the SQL (snake_case) names.
 */
export function datePrecisionCheck(dateColumn: string, precisionColumn: string): SQL {
  return sql.raw(
    `(${precisionColumn} = 'unknown' AND ${dateColumn} IS NULL) OR ` +
      `(${precisionColumn} <> 'unknown' AND ${dateColumn} IS NOT NULL)`,
  );
}
