import { describe, expect, it } from "vitest";
import type { PartialDate } from "@/lib/partial-date";
import {
  checkPartnershipRules,
  findLifeConflict,
  toCanonicalPair,
  type Life,
} from "@/lib/partnerships/rules";

const UNKNOWN: PartialDate = { date: null, precision: "unknown" };

function year(value: number, precision: "year" | "approx" = "year"): PartialDate {
  return { date: `${value}-01-01`, precision };
}

function life(birth: PartialDate, death: PartialDate = UNKNOWN): Life {
  return { birth, death };
}

describe("toCanonicalPair", () => {
  it("keeps the smaller id first in both directions", () => {
    const expected = { personAId: "a-1", personBId: "b-2" };
    expect(toCanonicalPair("a-1", "b-2")).toEqual(expected);
    expect(toCanonicalPair("b-2", "a-1")).toEqual(expected);
  });

  it('compares by code point, as COLLATE "C" does', () => {
    // A locale-aware comparison would put "a" before "B".
    expect(toCanonicalPair("a", "B")).toEqual({ personAId: "B", personBId: "a" });
  });
});

describe("checkPartnershipRules", () => {
  it("accepts an empty union", () => {
    expect(checkPartnershipRules({})).toEqual([]);
  });

  it("accepts an ended union with an unknown end", () => {
    expect(checkPartnershipRules({ hasEnded: true })).toEqual([]);
  });

  it.each([
    ["an end date", { endDate: "1990-01-01", endDatePrecision: "year" as const }],
    ["an end precision", { endDatePrecision: "approx" as const }],
    ["an end note", { endDateNote: "divorcio" }],
  ])("rejects %s when the union has not ended", (_what, end) => {
    expect(checkPartnershipRules({ hasEnded: false, ...end })).toEqual([
      { path: ["endDate"], message: "partnerships.validation.endNotAllowed" },
    ]);
  });

  it("checks each date against its precision", () => {
    const union = {
      startDate: "1950-06-01",
      startDatePrecision: "year" as const,
      hasEnded: true,
      endDatePrecision: "exact" as const,
    };
    expect(checkPartnershipRules(union)).toEqual([
      { path: ["startDate"], message: "persons.validation.invalidYear" },
      { path: ["endDate"], message: "persons.validation.dateRequired" },
    ]);
  });

  it("rejects an end before the start", () => {
    const union = {
      startDate: "1960-05-10",
      startDatePrecision: "exact" as const,
      hasEnded: true,
      endDate: "1960-05-09",
      endDatePrecision: "exact" as const,
    };
    expect(checkPartnershipRules(union)).toEqual([
      { path: ["endDate"], message: "partnerships.validation.endBeforeStart" },
    ]);
  });

  it("accepts an end in the same year when one date is not exact", () => {
    const union = {
      startDate: "1960-05-10",
      startDatePrecision: "exact" as const,
      hasEnded: true,
      endDate: "1960-01-01",
      endDatePrecision: "approx" as const,
    };
    expect(checkPartnershipRules(union)).toEqual([]);
  });
});

describe("findLifeConflict", () => {
  const start = (value: PartialDate) => ({
    startDate: value.date,
    startDatePrecision: value.precision,
  });
  const end = (value: PartialDate) => ({
    hasEnded: true,
    endDate: value.date,
    endDatePrecision: value.precision,
  });

  it("finds a start before the birth", () => {
    expect(findLifeConflict(start(year(1940)), life(year(1950)))).toEqual({
      field: "startDate",
      kind: "beforeBirth",
    });
  });

  it("finds an end before the birth", () => {
    expect(findLifeConflict(end(year(1940)), life(year(1950)))).toEqual({
      field: "endDate",
      kind: "beforeBirth",
    });
  });

  it("finds a start after the death", () => {
    expect(findLifeConflict(start(year(2001)), life(year(1950), year(2000)))).toEqual({
      field: "startDate",
      kind: "afterDeath",
    });
  });

  it("finds an end after the death", () => {
    expect(findLifeConflict(end(year(2005)), life(year(1950), year(2000)))).toEqual({
      field: "endDate",
      kind: "afterDeath",
    });
  });

  it("counts approximate years", () => {
    expect(findLifeConflict(start(year(1940, "approx")), life(year(1950)))).toEqual({
      field: "startDate",
      kind: "beforeBirth",
    });
  });

  it("accepts dates in the same year as the birth and the death", () => {
    const union = { ...start(year(1950)), ...end(year(2000)) };
    expect(findLifeConflict(union, life(year(1950), year(2000)))).toBeNull();
  });

  it("never conflicts with unknown dates", () => {
    expect(findLifeConflict(start(year(1900)), life(UNKNOWN))).toBeNull();
    expect(findLifeConflict({}, life(year(1950), year(2000)))).toBeNull();
  });
});
