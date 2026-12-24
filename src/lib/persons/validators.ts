// src/lib/persons/validators.ts
// Zod contracts of the persons API. Pure: also used by the client form before submitting.
import { z } from "zod/v4";
import { DATE_PRECISION, NAME_STATUS, REVIEW_STATUS, SEX } from "@/db/schema/enums";
import { partialWithoutDefaults } from "@/lib/patch";
import { checkPersonRules } from "./rules";
import { VALIDATION } from "./validation-keys";

export const NAME_MAX_LENGTH = 200;
export const PLACE_MAX_LENGTH = 200;
export const DATE_NOTE_MAX_LENGTH = 500;
export const NOTES_MAX_LENGTH = 5000;

/** Trimmed optional text; an empty string is stored as null. */
export function optionalText(maxLength: number) {
  return z
    .string({ error: VALIDATION.invalid })
    .trim()
    .max(maxLength, { error: VALIDATION.tooLong })
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional();
}

// Dates are checked against their precision by the cross-field rules (partialDateIssue).
export const partialDateValue = z
  .string({ error: VALIDATION.invalid })
  .trim()
  .nullable()
  .optional();
export const datePrecision = z
  .enum(DATE_PRECISION, { error: VALIDATION.invalid })
  .default("unknown");

/**
 * Writable fields only: `.strict()` rejects id, ownerId, createdAt, updatedAt and deletedAt
 * (owner_id always comes from the session).
 */
export const personBaseSchema = z.strictObject({
  givenName: optionalText(NAME_MAX_LENGTH),
  familyName: optionalText(NAME_MAX_LENGTH),
  nameStatus: z.enum(NAME_STATUS, { error: VALIDATION.invalid }).default("known"),
  sex: z.enum(SEX, { error: VALIDATION.invalid }).nullable().optional(),
  isLiving: z.boolean({ error: VALIDATION.invalid }).nullable().optional(),
  inTree: z.boolean({ error: VALIDATION.invalid }).default(true),
  birthDate: partialDateValue,
  birthDatePrecision: datePrecision,
  birthDateNote: optionalText(DATE_NOTE_MAX_LENGTH),
  birthPlace: optionalText(PLACE_MAX_LENGTH),
  deathDate: partialDateValue,
  deathDatePrecision: datePrecision,
  deathDateNote: optionalText(DATE_NOTE_MAX_LENGTH),
  deathPlace: optionalText(PLACE_MAX_LENGTH),
  reviewStatus: z.enum(REVIEW_STATUS, { error: VALIDATION.invalid }).default("ok"),
  notes: optionalText(NOTES_MAX_LENGTH),
});

export const createPersonSchema = personBaseSchema.superRefine((input, ctx) => {
  for (const issue of checkPersonRules(input)) {
    ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
  }
});

/**
 * PATCH: no defaults (absent keys stay absent). Cross-field rules run in updatePerson on the
 * current record merged with the patch.
 */
export const updatePersonSchema = partialWithoutDefaults(personBaseSchema).strict();

export type CreatePersonInput = z.infer<typeof createPersonSchema>;
export type CreatePersonPayload = z.input<typeof createPersonSchema>;
export type UpdatePersonInput = z.infer<typeof updatePersonSchema>;
