// src/db/schema/enums.ts
// Enum values stored as text. Dependency-free on purpose: src/lib (and client forms through
// the validators) import these lists without pulling in drizzle-orm.

export const DATE_PRECISION = ["exact", "year", "approx", "unknown"] as const;
export const NAME_STATUS = ["known", "unknown", "doubtful"] as const;
export const SEX = ["female", "male", "unknown"] as const;
export const REVIEW_STATUS = ["ok", "needs_review"] as const;
export const PARENT_CHILD_KIND = ["biological", "adoptive", "step", "unknown"] as const;

export type DatePrecision = (typeof DATE_PRECISION)[number];
export type NameStatus = (typeof NAME_STATUS)[number];
export type Sex = (typeof SEX)[number];
export type ReviewStatus = (typeof REVIEW_STATUS)[number];
export type ParentChildKind = (typeof PARENT_CHILD_KIND)[number];
