// src/lib/parent-child/validation-keys.ts
// Validation messages are i18n keys (messages/es.json), as in persons.
export const LINK_VALIDATION = {
  invalid: "parentChild.validation.invalid",
  selfLink: "parentChild.validation.selfLink",
  tooManyBiologicalParents: "parentChild.validation.tooManyBiologicalParents",
  birthOrderConflict: "parentChild.validation.birthOrderConflict",
  cycle: "parentChild.validation.cycle",
} as const;

export type LinkValidationKey = (typeof LINK_VALIDATION)[keyof typeof LINK_VALIDATION];

const KNOWN_KEYS: ReadonlySet<string> = new Set(Object.values(LINK_VALIDATION));

function isLinkValidationKey(message: string): message is LinkValidationKey {
  return KNOWN_KEYS.has(message);
}

/** Maps any issue message to a known i18n key; unknown messages fall back to `invalid`. */
export function toLinkValidationKey(message: string | undefined): LinkValidationKey {
  return message !== undefined && isLinkValidationKey(message) ? message : LINK_VALIDATION.invalid;
}
