import { describe, expect, it } from "vitest";
import {
  endsBeforeStart,
  formatPartialYear,
  fromPartialDateFormValue,
  isValidIsoDate,
  isYearOnlyDate,
  partialDateYear,
  toPartialDateFormValue,
} from "@/lib/partial-date";

describe("isValidIsoDate", () => {
  it("accepts a real calendar date", () => {
    expect(isValidIsoDate("2024-02-29")).toBe(true);
  });

  it("rejects impossible days and wrong formats", () => {
    expect(isValidIsoDate("2023-02-29")).toBe(false);
    expect(isValidIsoDate("2023-13-01")).toBe(false);
    expect(isValidIsoDate("1950")).toBe(false);
    expect(isValidIsoDate("1950-1-1")).toBe(false);
  });
});

describe("isYearOnlyDate", () => {
  it("rejects year zero and accepts year one", () => {
    expect(isYearOnlyDate("0000-01-01")).toBe(false);
    expect(isYearOnlyDate("0001-01-01")).toBe(true);
  });

  it("accepts YYYY-01-01 only", () => {
    expect(isYearOnlyDate("1920-01-01")).toBe(true);
    expect(isYearOnlyDate("1920-03-01")).toBe(false);
  });
});

describe("partialDateYear", () => {
  it("returns the year of a stored date", () => {
    expect(partialDateYear("1920-01-01")).toBe(1920);
  });

  it("returns null for null or malformed values", () => {
    expect(partialDateYear(null)).toBeNull();
    expect(partialDateYear("abc")).toBeNull();
  });
});

describe("formatPartialYear", () => {
  it("shows the plain year for exact and year precision", () => {
    expect(formatPartialYear({ date: "1950-06-12", precision: "exact" })).toBe("1950");
    expect(formatPartialYear({ date: "1950-01-01", precision: "year" })).toBe("1950");
  });

  it("prefixes approx years with ~", () => {
    expect(formatPartialYear({ date: "1918-01-01", precision: "approx" })).toBe("~1918");
  });

  it("returns null for unknown dates", () => {
    expect(formatPartialYear({ date: null, precision: "unknown" })).toBeNull();
  });
});

describe("toPartialDateFormValue", () => {
  it("keeps the full date for exact", () => {
    expect(toPartialDateFormValue({ date: "1950-06-12", precision: "exact" })).toEqual({
      precision: "exact",
      value: "1950-06-12",
    });
  });

  it("shows only the year for year and approx", () => {
    expect(toPartialDateFormValue({ date: "1918-01-01", precision: "approx" })).toEqual({
      precision: "approx",
      value: "1918",
    });
  });

  it("is empty for unknown", () => {
    expect(toPartialDateFormValue({ date: null, precision: "unknown" })).toEqual({
      precision: "unknown",
      value: "",
    });
  });
});

describe("fromPartialDateFormValue", () => {
  it("stores a year as YYYY-01-01", () => {
    expect(fromPartialDateFormValue({ precision: "year", value: " 1920 " })).toEqual({
      precision: "year",
      date: "1920-01-01",
    });
  });

  it("pads short years to four digits", () => {
    expect(fromPartialDateFormValue({ precision: "approx", value: "980" })).toEqual({
      precision: "approx",
      date: "0980-01-01",
    });
  });

  it("keeps an exact date as typed", () => {
    expect(fromPartialDateFormValue({ precision: "exact", value: "1950-06-12" })).toEqual({
      precision: "exact",
      date: "1950-06-12",
    });
  });

  it("drops any value when the precision is unknown", () => {
    expect(fromPartialDateFormValue({ precision: "unknown", value: "1950" })).toEqual({
      precision: "unknown",
      date: null,
    });
  });

  it("returns a null date when the value is empty", () => {
    expect(fromPartialDateFormValue({ precision: "year", value: "  " })).toEqual({
      precision: "year",
      date: null,
    });
  });

  it("passes an invalid year through so validation can report it", () => {
    expect(fromPartialDateFormValue({ precision: "year", value: "19x0" })).toEqual({
      precision: "year",
      date: "19x0",
    });
  });
});

describe("endsBeforeStart", () => {
  it("compares full dates when both are exact", () => {
    const start = { date: "1950-06-12", precision: "exact" as const };
    expect(endsBeforeStart(start, { date: "1950-06-11", precision: "exact" })).toBe(true);
    expect(endsBeforeStart(start, { date: "1950-06-12", precision: "exact" })).toBe(false);
  });

  it("compares years when any side is not exact", () => {
    const start = { date: "1950-06-12", precision: "exact" as const };
    expect(endsBeforeStart(start, { date: "1949-01-01", precision: "year" })).toBe(true);
    expect(endsBeforeStart(start, { date: "1950-01-01", precision: "approx" })).toBe(false);
  });

  it("never conflicts when a date is unknown or malformed", () => {
    const start = { date: "1950-06-12", precision: "exact" as const };
    expect(endsBeforeStart(start, { date: null, precision: "unknown" })).toBe(false);
    expect(endsBeforeStart({ date: "bad", precision: "year" }, start)).toBe(false);
  });
});
