import { describe, expect, it } from "vitest";
import { checkPersonRules } from "@/lib/persons/rules";
import { createPersonSchema, updatePersonSchema } from "@/lib/persons/validators";
import { VALIDATION } from "@/lib/persons/validation-keys";

function messagesOf(body: unknown): Array<{ path: PropertyKey[]; message: string }> {
  const parsed = createPersonSchema.safeParse(body);
  if (parsed.success) return [];
  return parsed.error.issues.map((issue) => ({ path: issue.path, message: issue.message }));
}

describe("createPersonSchema", () => {
  it("accepts a minimal known person and applies defaults", () => {
    const parsed = createPersonSchema.parse({ givenName: "Ana" });
    expect(parsed).toEqual({
      givenName: "Ana",
      nameStatus: "known",
      inTree: true,
      birthDatePrecision: "unknown",
      deathDatePrecision: "unknown",
      reviewStatus: "ok",
    });
  });

  it("trims texts and stores empty strings as null", () => {
    const parsed = createPersonSchema.parse({ givenName: "  Ana ", familyName: "", notes: " " });
    expect(parsed).toMatchObject({ givenName: "Ana", familyName: null, notes: null });
  });

  it("requires a name part when the name is known", () => {
    expect(messagesOf({ familyName: "  " })).toEqual([
      { path: ["givenName"], message: VALIDATION.knownNameRequired },
    ]);
  });

  it("allows an unknown name without parts", () => {
    expect(createPersonSchema.safeParse({ nameStatus: "unknown" }).success).toBe(true);
  });

  it("requires a date when the precision is not unknown", () => {
    expect(messagesOf({ givenName: "Ana", birthDatePrecision: "exact" })).toEqual([
      { path: ["birthDate"], message: VALIDATION.dateRequired },
    ]);
  });

  it("rejects a date without precision", () => {
    expect(messagesOf({ givenName: "Ana", deathDate: "1990-01-01" })).toEqual([
      { path: ["deathDate"], message: VALIDATION.dateNotAllowed },
    ]);
  });

  it("rejects an impossible exact date", () => {
    expect(
      messagesOf({ givenName: "Ana", birthDate: "1950-02-30", birthDatePrecision: "exact" }),
    ).toEqual([{ path: ["birthDate"], message: VALIDATION.invalidDate }]);
  });

  it("requires YYYY-01-01 for year precision", () => {
    expect(
      messagesOf({ givenName: "Ana", birthDate: "1950-03-01", birthDatePrecision: "year" }),
    ).toEqual([{ path: ["birthDate"], message: VALIDATION.invalidYear }]);
  });

  it("accepts year and approx dates stored as YYYY-01-01", () => {
    const body = {
      givenName: "Ana",
      birthDate: "1918-01-01",
      birthDatePrecision: "approx",
      deathDate: "1990-01-01",
      deathDatePrecision: "year",
    };
    expect(createPersonSchema.safeParse(body).success).toBe(true);
  });

  it("rejects a death year before the birth year", () => {
    const body = {
      givenName: "Ana",
      birthDate: "1950-01-01",
      birthDatePrecision: "year",
      deathDate: "1949-01-01",
      deathDatePrecision: "year",
    };
    expect(messagesOf(body)).toEqual([
      { path: ["deathDate"], message: VALIDATION.deathBeforeBirth },
    ]);
  });

  it("rejects an exact death date before an exact birth date in the same year", () => {
    const body = {
      givenName: "Ana",
      birthDate: "1950-06-12",
      birthDatePrecision: "exact",
      deathDate: "1950-06-01",
      deathDatePrecision: "exact",
    };
    expect(messagesOf(body)).toEqual([
      { path: ["deathDate"], message: VALIDATION.deathBeforeBirth },
    ]);
  });

  it.each(["id", "ownerId", "createdAt", "updatedAt", "deletedAt"])(
    "rejects the server-owned field %s",
    (field) => {
      expect(createPersonSchema.safeParse({ givenName: "Ana", [field]: "x" }).success).toBe(false);
    },
  );

  it("uses i18n keys for type and length errors", () => {
    expect(messagesOf({ givenName: "a".repeat(201) })).toEqual([
      { path: ["givenName"], message: VALIDATION.tooLong },
    ]);
    expect(messagesOf({ givenName: "Ana", sex: "other" })).toEqual([
      { path: ["sex"], message: VALIDATION.invalid },
    ]);
  });
});

describe("updatePersonSchema", () => {
  it("does not inject create defaults for absent keys", () => {
    expect(updatePersonSchema.parse({ notes: "Nueva nota" })).toEqual({ notes: "Nueva nota" });
  });

  it("still validates the fields it receives", () => {
    expect(updatePersonSchema.safeParse({ nameStatus: "maybe" }).success).toBe(false);
  });

  it("rejects server-owned fields", () => {
    expect(updatePersonSchema.safeParse({ ownerId: "someone" }).success).toBe(false);
  });
});

describe("checkPersonRules on a merged PATCH", () => {
  const current = {
    givenName: "Ana",
    familyName: null,
    nameStatus: "known" as const,
    birthDate: "1950-01-01",
    birthDatePrecision: "year" as const,
    deathDate: null,
    deathDatePrecision: "unknown" as const,
  };

  it("accepts a patch that is only valid with the current record", () => {
    const patch = { nameStatus: "known" as const };
    // Alone, the patch lacks a name part; the record provides it.
    expect(checkPersonRules(patch)).toEqual([
      { path: ["givenName"], message: VALIDATION.knownNameRequired },
    ]);
    expect(checkPersonRules({ ...current, ...patch })).toEqual([]);
  });

  it("rejects a patch that is only invalid with the current record", () => {
    const patch = { deathDate: "1940-01-01", deathDatePrecision: "year" as const };
    const deathBeforeBirth = { path: ["deathDate"], message: VALIDATION.deathBeforeBirth };
    // Alone, the patch has no birth date to conflict with.
    expect(checkPersonRules(patch)).not.toContainEqual(deathBeforeBirth);
    expect(checkPersonRules({ ...current, ...patch })).toEqual([deathBeforeBirth]);
  });
});
