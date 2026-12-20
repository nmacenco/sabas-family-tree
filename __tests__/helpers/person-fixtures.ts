// __tests__/helpers/person-fixtures.ts
import type { PersonRow } from "@/lib/persons/dto";

export function buildPersonRow(overrides: Partial<PersonRow> = {}): PersonRow {
  return {
    id: "person-1",
    givenName: "Ana",
    familyName: "García",
    nameStatus: "known",
    sex: "female",
    isLiving: true,
    inTree: true,
    birthDate: "1950-06-12",
    birthDatePrecision: "exact",
    birthDateNote: null,
    birthPlace: "Toledo",
    deathDate: null,
    deathDatePrecision: "unknown",
    deathDateNote: null,
    deathPlace: null,
    reviewStatus: "ok",
    notes: null,
    ownerId: "owner-1",
    createdAt: new Date("2026-12-01T10:00:00Z"),
    updatedAt: new Date("2026-12-01T10:00:00Z"),
    deletedAt: null,
    ...overrides,
  };
}
