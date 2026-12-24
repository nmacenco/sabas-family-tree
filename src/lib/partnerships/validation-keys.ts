// src/lib/partnerships/validation-keys.ts
// Validation messages are i18n keys (messages/es.json). The partial dates and the notes reuse
// the generic persons.validation.* keys.
import { VALIDATION } from "@/lib/persons/validation-keys";

export const PARTNERSHIP_VALIDATION = {
  invalid: "partnerships.validation.invalid",
  samePerson: "partnerships.validation.samePerson",
  endNotAllowed: "partnerships.validation.endNotAllowed",
  endBeforeStart: "partnerships.validation.endBeforeStart",
  beforeBirth: "partnerships.validation.beforeBirth",
  afterDeath: "partnerships.validation.afterDeath",
} as const;

const SHARED_KEYS = [
  VALIDATION.invalid,
  VALIDATION.tooLong,
  VALIDATION.dateRequired,
  VALIDATION.dateNotAllowed,
  VALIDATION.invalidDate,
  VALIDATION.invalidYear,
] as const;

export type PartnershipValidationKey =
  | (typeof PARTNERSHIP_VALIDATION)[keyof typeof PARTNERSHIP_VALIDATION]
  | (typeof SHARED_KEYS)[number];

const KNOWN_KEYS: ReadonlySet<string> = new Set([
  ...Object.values(PARTNERSHIP_VALIDATION),
  ...SHARED_KEYS,
]);

function isPartnershipValidationKey(message: string): message is PartnershipValidationKey {
  return KNOWN_KEYS.has(message);
}

/** Maps any issue message to a known i18n key; unknown messages fall back to `invalid`. */
export function toPartnershipValidationKey(message: string): PartnershipValidationKey {
  return isPartnershipValidationKey(message) ? message : PARTNERSHIP_VALIDATION.invalid;
}
