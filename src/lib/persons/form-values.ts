// src/lib/persons/form-values.ts
// Pure mapping between a person, the form state and the API payload.
import type { NameStatus, ReviewStatus, Sex } from "@/db/schema/enums";
import {
  fromPartialDateFormValue,
  toPartialDateFormValue,
  type PartialDateFormValue,
} from "@/lib/partial-date";
import type { PersonDto } from "./dto";
import { toValidationKey, type ValidationKey } from "./validation-keys";
import type { CreatePersonPayload } from "./validators";

/** Three-state answer for `is_living` (null counts as living, per the privacy ADR). */
export const LIVING_ANSWERS = ["yes", "no", "unknown"] as const;
export type LivingAnswer = (typeof LIVING_ANSWERS)[number];

export type LifeEventFormValues = { date: PartialDateFormValue; note: string; place: string };

export type PersonFormValues = {
  givenName: string;
  familyName: string;
  nameStatus: NameStatus;
  sex: Sex | "";
  isLiving: LivingAnswer;
  inTree: boolean;
  birth: LifeEventFormValues;
  death: LifeEventFormValues;
  reviewStatus: ReviewStatus;
  notes: string;
};

/** Field name (as in the API payload) → i18n key of its first error. */
export type FieldErrors = Partial<Record<string, ValidationKey>>;

const EMPTY_EVENT: LifeEventFormValues = {
  date: { precision: "unknown", value: "" },
  note: "",
  place: "",
};

export const EMPTY_PERSON_FORM: PersonFormValues = {
  givenName: "",
  familyName: "",
  nameStatus: "known",
  sex: "",
  isLiving: "unknown",
  inTree: true,
  birth: EMPTY_EVENT,
  death: EMPTY_EVENT,
  reviewStatus: "ok",
  notes: "",
};

export function toLivingAnswer(isLiving: boolean | null): LivingAnswer {
  if (isLiving === null) return "unknown";
  return isLiving ? "yes" : "no";
}

function fromLivingAnswer(answer: LivingAnswer): boolean | null {
  if (answer === "unknown") return null;
  return answer === "yes";
}

export function toPersonFormValues(person: PersonDto): PersonFormValues {
  return {
    givenName: person.givenName ?? "",
    familyName: person.familyName ?? "",
    nameStatus: person.nameStatus,
    sex: person.sex ?? "",
    isLiving: toLivingAnswer(person.isLiving),
    inTree: person.inTree,
    birth: {
      date: toPartialDateFormValue({
        date: person.birthDate,
        precision: person.birthDatePrecision,
      }),
      note: person.birthDateNote ?? "",
      place: person.birthPlace ?? "",
    },
    death: {
      date: toPartialDateFormValue({
        date: person.deathDate,
        precision: person.deathDatePrecision,
      }),
      note: person.deathDateNote ?? "",
      place: person.deathPlace ?? "",
    },
    reviewStatus: person.reviewStatus,
    notes: person.notes ?? "",
  };
}

/** Full payload: the form always sends every field, for both POST and PATCH. */
export function toPersonPayload(values: PersonFormValues): CreatePersonPayload {
  const birth = fromPartialDateFormValue(values.birth.date);
  const death = fromPartialDateFormValue(values.death.date);
  return {
    givenName: values.givenName,
    familyName: values.familyName,
    nameStatus: values.nameStatus,
    sex: values.sex === "" ? null : values.sex,
    isLiving: fromLivingAnswer(values.isLiving),
    inTree: values.inTree,
    birthDate: birth.date,
    birthDatePrecision: birth.precision,
    birthDateNote: values.birth.note,
    birthPlace: values.birth.place,
    deathDate: death.date,
    deathDatePrecision: death.precision,
    deathDateNote: values.death.note,
    deathPlace: values.death.place,
    reviewStatus: values.reviewStatus,
    notes: values.notes,
  };
}

/** True when death data exists but the person is not marked as not living. */
export function suggestsNotLiving(values: PersonFormValues): boolean {
  const hasDeathData =
    values.death.date.precision !== "unknown" || values.death.place.trim() !== "";
  return hasDeathData && values.isLiving !== "no";
}

/** Zod or rule issues → first error per field. Issues without a field go under `form`. */
export function issuesToFieldErrors(
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>,
): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0];
    const key = typeof field === "string" ? field : "form";
    errors[key] ??= toValidationKey(issue.message);
  }
  return errors;
}
