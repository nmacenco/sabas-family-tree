import { describe, expect, it } from "vitest";
import { toPersonDto } from "@/lib/persons/dto";
import {
  EMPTY_PERSON_FORM,
  issuesToFieldErrors,
  suggestsNotLiving,
  toPersonFormValues,
  toPersonPayload,
} from "@/lib/persons/form-values";
import { createPersonSchema } from "@/lib/persons/validators";
import { VALIDATION } from "@/lib/persons/validation-keys";
import { buildPersonRow } from "../helpers/person-fixtures";

describe("toPersonFormValues / toPersonPayload", () => {
  it("round-trips a stored person through the form", () => {
    const row = buildPersonRow({
      isLiving: null,
      sex: null,
      deathDate: "1999-01-01",
      deathDatePrecision: "approx",
      deathDateNote: "según la familia",
    });
    const values = toPersonFormValues(toPersonDto(row));
    expect(values.isLiving).toBe("unknown");
    expect(values.sex).toBe("");
    expect(values.death.date).toEqual({ precision: "approx", value: "1999" });

    const parsed = createPersonSchema.parse(toPersonPayload(values));
    expect(parsed).toMatchObject({
      givenName: "Ana",
      sex: null,
      isLiving: null,
      deathDate: "1999-01-01",
      deathDatePrecision: "approx",
      deathDateNote: "según la familia",
    });
  });

  it("maps the living answers to booleans", () => {
    expect(toPersonPayload({ ...EMPTY_PERSON_FORM, isLiving: "yes" }).isLiving).toBe(true);
    expect(toPersonPayload({ ...EMPTY_PERSON_FORM, isLiving: "no" }).isLiving).toBe(false);
    expect(toPersonFormValues(toPersonDto(buildPersonRow({ isLiving: false }))).isLiving).toBe(
      "no",
    );
  });
});

describe("suggestsNotLiving", () => {
  it("suggests when there is death data and the person is not marked as not living", () => {
    const values = {
      ...EMPTY_PERSON_FORM,
      death: { ...EMPTY_PERSON_FORM.death, place: "Toledo" },
    };
    expect(suggestsNotLiving(values)).toBe(true);
    expect(suggestsNotLiving({ ...values, isLiving: "no" })).toBe(false);
  });

  it("does not suggest without death data", () => {
    expect(suggestsNotLiving(EMPTY_PERSON_FORM)).toBe(false);
  });
});

describe("issuesToFieldErrors", () => {
  it("keeps the first known key per field and sends field-less issues to form", () => {
    const errors = issuesToFieldErrors([
      { path: ["givenName"], message: VALIDATION.knownNameRequired },
      { path: ["givenName"], message: VALIDATION.tooLong },
      { path: ["sex"], message: "Invalid option" },
      { path: [], message: "Unrecognized key" },
    ]);
    expect(errors).toEqual({
      givenName: VALIDATION.knownNameRequired,
      sex: VALIDATION.invalid,
      form: VALIDATION.invalid,
    });
  });
});
