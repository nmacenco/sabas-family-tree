// src/lib/partnerships/validators.ts
// Zod contract of POST /api/v1/partnerships. Pure: the client form also uses it before sending.
// `owner_id` always comes from the session.
import { z } from "zod/v4";
import {
  DATE_NOTE_MAX_LENGTH,
  datePrecision,
  optionalText,
  partialDateValue,
} from "@/lib/persons/validators";
import { checkPartnershipRules } from "./rules";
import { PARTNERSHIP_VALIDATION } from "./validation-keys";

const personId = z
  .string({ error: PARTNERSHIP_VALIDATION.invalid })
  .trim()
  .min(1, { error: PARTNERSHIP_VALIDATION.invalid });

/** Writable union fields. Phase 2 derives the PATCH schema from them. */
const unionShape = {
  startDate: partialDateValue,
  startDatePrecision: datePrecision,
  startDateNote: optionalText(DATE_NOTE_MAX_LENGTH),
  hasEnded: z.boolean({ error: PARTNERSHIP_VALIDATION.invalid }).default(false),
  endDate: partialDateValue,
  endDatePrecision: datePrecision,
  endDateNote: optionalText(DATE_NOTE_MAX_LENGTH),
};

/** The ids may come in any order; the core stores the canonical pair. */
export const createPartnershipSchema = z
  .strictObject({ personAId: personId, personBId: personId, ...unionShape })
  .superRefine((input, ctx) => {
    if (input.personAId === input.personBId) {
      ctx.addIssue({
        code: "custom",
        path: ["personBId"],
        message: PARTNERSHIP_VALIDATION.samePerson,
      });
    }
    for (const issue of checkPartnershipRules(input)) {
      ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  });

export type CreatePartnershipInput = z.infer<typeof createPartnershipSchema>;
export type CreatePartnershipPayload = z.input<typeof createPartnershipSchema>;
