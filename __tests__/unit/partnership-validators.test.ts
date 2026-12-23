import { describe, expect, it } from "vitest";
import { createPartnershipSchema } from "@/lib/partnerships/validators";

const PAIR = { personAId: "a", personBId: "b" };

function messages(input: unknown) {
  const result = createPartnershipSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map(({ path, message }) => ({ path, message }));
}

describe("createPartnershipSchema", () => {
  it.each(["year", "approx"])("rejects year zero with %s precision", (precision) => {
    expect(messages({ ...PAIR, startDate: "0000-01-01", startDatePrecision: precision })).toEqual([
      { path: ["startDate"], message: "persons.validation.invalidYear" },
    ]);
  });

  it("accepts the minimal body with defaults", () => {
    expect(createPartnershipSchema.parse(PAIR)).toEqual({
      ...PAIR,
      startDatePrecision: "unknown",
      hasEnded: false,
      endDatePrecision: "unknown",
    });
  });

  it("stores empty notes as null", () => {
    const parsed = createPartnershipSchema.parse({ ...PAIR, startDateNote: "  " });
    expect(parsed.startDateNote).toBeNull();
  });

  it("rejects the same person on both sides", () => {
    expect(messages({ personAId: "a", personBId: " a " })).toEqual([
      { path: ["personBId"], message: "partnerships.validation.samePerson" },
    ]);
  });

  it("rejects a date that does not match its precision", () => {
    expect(messages({ ...PAIR, startDate: "1950-02-30", startDatePrecision: "exact" })).toEqual([
      { path: ["startDate"], message: "persons.validation.invalidDate" },
    ]);
  });

  it("rejects end data without hasEnded", () => {
    expect(messages({ ...PAIR, endDateNote: "divorcio" })).toEqual([
      { path: ["endDate"], message: "partnerships.validation.endNotAllowed" },
    ]);
  });

  it.each([["ownerId"], ["id"], ["deletedAt"], ["createdAt"]])(
    "rejects the forbidden field %s",
    (field) => {
      expect(createPartnershipSchema.safeParse({ ...PAIR, [field]: "x" }).success).toBe(false);
    },
  );

  it("rejects missing or empty ids", () => {
    expect(messages({ personAId: "a" })).toEqual([
      { path: ["personBId"], message: "partnerships.validation.invalid" },
    ]);
    expect(messages({ personAId: "", personBId: "b" })).toContainEqual({
      path: ["personAId"],
      message: "partnerships.validation.invalid",
    });
  });
});
