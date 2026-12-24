import { describe, expect, it } from "vitest";
import {
  EMPTY_PARTNERSHIP_FORM,
  issuesToPartnershipErrors,
  toPartnershipFormValues,
  toUnionPayload,
} from "@/lib/partnerships/form-values";
import { createPartnershipSchema, updatePartnershipSchema } from "@/lib/partnerships/validators";

const ENDED_UNION = {
  startDate: "1972-03-04",
  startDatePrecision: "exact" as const,
  startDateNote: "Boda civil",
  hasEnded: true,
  endDate: "1990-01-01",
  endDatePrecision: "approx" as const,
  endDateNote: "Divorcio",
};

describe("partnership form values", () => {
  it("preserves an end recorded by another editor when only the start note changes", () => {
    const initial = EMPTY_PARTNERSHIP_FORM;
    const patch = updatePartnershipSchema.parse(
      toUnionPayload({ ...initial, startNote: "Ceremonia" }, initial),
    );
    expect(patch).toEqual({ startDateNote: "Ceremonia" });
    expect({ ...ENDED_UNION, ...patch }).toEqual({ ...ENDED_UNION, startDateNote: "Ceremonia" });
  });

  it("sends an empty patch for an unchanged union", () => {
    const initial = toPartnershipFormValues(ENDED_UNION);
    expect(toUnionPayload({ ...initial }, initial)).toEqual({});
  });

  it("explicitly clears stored end fields when the end is removed", () => {
    const initial = toPartnershipFormValues(ENDED_UNION);
    const patch = toUnionPayload({ ...initial, hasEnded: false }, initial);
    expect(updatePartnershipSchema.parse(patch)).toEqual({
      hasEnded: false,
      endDate: null,
      endDatePrecision: "unknown",
      endDateNote: null,
    });
  });

  it("round-trips a stored union through the form", () => {
    const values = toPartnershipFormValues(ENDED_UNION);
    expect(values.end).toEqual({ precision: "approx", value: "1990" });
    const parsed = createPartnershipSchema.parse({
      personAId: "a",
      personBId: "b",
      ...toUnionPayload(values),
    });
    expect(parsed).toEqual({ personAId: "a", personBId: "b", ...ENDED_UNION });
  });

  it("sends an empty end when the union has not ended", () => {
    const values = { ...toPartnershipFormValues(ENDED_UNION), hasEnded: false };
    expect(toUnionPayload(values)).toMatchObject({
      hasEnded: false,
      endDate: null,
      endDatePrecision: "unknown",
      endDateNote: "",
    });
  });

  it("maps the empty form to a payload with unknown dates", () => {
    expect(toUnionPayload(EMPTY_PARTNERSHIP_FORM)).toEqual({
      startDate: null,
      startDatePrecision: "unknown",
      startDateNote: "",
      hasEnded: false,
      endDate: null,
      endDatePrecision: "unknown",
      endDateNote: "",
    });
  });

  it("keeps the first known error per field and maps unknown messages", () => {
    expect(
      issuesToPartnershipErrors([
        { path: ["endDate"], message: "partnerships.validation.afterDeath" },
        { path: ["endDate"], message: "partnerships.validation.endBeforeStart" },
        { path: ["startDate"], message: "persons.validation.invalidYear" },
        { path: [], message: "Something raw" },
      ]),
    ).toEqual({
      endDate: "partnerships.validation.afterDeath",
      startDate: "persons.validation.invalidYear",
      form: "partnerships.validation.invalid",
    });
  });
});
