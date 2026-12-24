// src/lib/persons/validation-keys.ts
// Validation messages are i18n keys (messages/es.json); the form translates them and never
// shows raw Zod text (docs/design/ux.md > Formularios).
export const VALIDATION = {
  invalid: "persons.validation.invalid",
  tooLong: "persons.validation.tooLong",
  knownNameRequired: "persons.validation.knownNameRequired",
  dateRequired: "persons.validation.dateRequired",
  dateNotAllowed: "persons.validation.dateNotAllowed",
  invalidDate: "persons.validation.invalidDate",
  invalidYear: "persons.validation.invalidYear",
  deathBeforeBirth: "persons.validation.deathBeforeBirth",
  birthOrderConflict: "persons.validation.birthOrderConflict",
  partnershipBeforeBirth: "persons.validation.partnershipBeforeBirth",
  partnershipAfterDeath: "persons.validation.partnershipAfterDeath",
} as const;

export type ValidationKey = (typeof VALIDATION)[keyof typeof VALIDATION];

const KNOWN_KEYS: ReadonlySet<string> = new Set(Object.values(VALIDATION));

function isValidationKey(message: string): message is ValidationKey {
  return KNOWN_KEYS.has(message);
}

/** Maps any issue message to a known i18n key; unknown messages fall back to `invalid`. */
export function toValidationKey(message: string): ValidationKey {
  return isValidationKey(message) ? message : VALIDATION.invalid;
}
