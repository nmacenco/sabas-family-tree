// src/lib/partnerships/form-values.ts
// Pure mapping between a union, the form state and the API payload.
import { firstErrorPerField, type FieldErrorMap } from "@/lib/field-errors";
import {
  fromPartialDateFormValue,
  toPartialDateFormValue,
  type PartialDateFormValue,
} from "@/lib/partial-date";
import type { UnionFields } from "./rules";
import { toPartnershipValidationKey, type PartnershipValidationKey } from "./validation-keys";
import type { CreatePartnershipPayload } from "./validators";

export type PartnershipFormValues = {
  start: PartialDateFormValue;
  startNote: string;
  hasEnded: boolean;
  end: PartialDateFormValue;
  endNote: string;
};

export type PartnershipFieldErrors = FieldErrorMap<PartnershipValidationKey>;

export type UnionPayload = Omit<CreatePartnershipPayload, "personAId" | "personBId">;

const UNKNOWN_DATE: PartialDateFormValue = { precision: "unknown", value: "" };

export const EMPTY_PARTNERSHIP_FORM: PartnershipFormValues = {
  start: UNKNOWN_DATE,
  startNote: "",
  hasEnded: false,
  end: UNKNOWN_DATE,
  endNote: "",
};

export function toPartnershipFormValues(union: Required<UnionFields>): PartnershipFormValues {
  return {
    start: toPartialDateFormValue({ date: union.startDate, precision: union.startDatePrecision }),
    startNote: union.startDateNote ?? "",
    hasEnded: union.hasEnded,
    end: toPartialDateFormValue({ date: union.endDate, precision: union.endDatePrecision }),
    endNote: union.endDateNote ?? "",
  };
}

/** Full payload. Without an end, the end fields go empty even if the form kept old values. */
export function toUnionPayload(values: PartnershipFormValues): UnionPayload {
  const start = fromPartialDateFormValue(values.start);
  const end = fromPartialDateFormValue(values.hasEnded ? values.end : UNKNOWN_DATE);
  return {
    startDate: start.date,
    startDatePrecision: start.precision,
    startDateNote: values.startNote,
    hasEnded: values.hasEnded,
    endDate: end.date,
    endDatePrecision: end.precision,
    endDateNote: values.hasEnded ? values.endNote : "",
  };
}

/** Zod or rule issues → first error per field. Issues without a field go under `form`. */
export function issuesToPartnershipErrors(
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>,
): PartnershipFieldErrors {
  return firstErrorPerField(issues, toPartnershipValidationKey);
}
