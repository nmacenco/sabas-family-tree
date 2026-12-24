// src/lib/partnerships/validators.ts
// Zod contracts of /api/v1/partnerships. Pure: the client forms also use them before sending.
// `owner_id` always comes from the session.
import { z } from "zod/v4";
import { partialWithoutDefaults } from "@/lib/patch";
import {
  DATE_NOTE_MAX_LENGTH,
  datePrecision,
  optionalText,
  partialDateValue,
} from "@/lib/persons/validators";
import { checkPartnershipRules, type UnionFields } from "./rules";
import { PARTNERSHIP_VALIDATION } from "./validation-keys";

const personId = z
  .string({ error: PARTNERSHIP_VALIDATION.invalid })
  .trim()
  .min(1, { error: PARTNERSHIP_VALIDATION.invalid });

/** Writable union fields. The members are not among them: they never change. */
const unionShape = {
  startDate: partialDateValue,
  startDatePrecision: datePrecision,
  startDateNote: optionalText(DATE_NOTE_MAX_LENGTH),
  hasEnded: z.boolean({ error: PARTNERSHIP_VALIDATION.invalid }).default(false),
  endDate: partialDateValue,
  endDatePrecision: datePrecision,
  endDateNote: optionalText(DATE_NOTE_MAX_LENGTH),
};

const unionObject = z.strictObject(unionShape);

function addRuleIssues(union: UnionFields, ctx: z.RefinementCtx) {
  for (const issue of checkPartnershipRules(union)) {
    ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
  }
}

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
    addRuleIssues(input, ctx);
  });

/** Validate the whole draft before sending only the edited fields. */
export const partnershipUnionSchema = unionObject.superRefine(addRuleIssues);

/**
 * PATCH: no defaults (absent keys stay absent) and no ids. The rules run in updatePartnership on
 * the current record merged with the patch.
 */
export const updatePartnershipSchema = partialWithoutDefaults(unionObject).strict();

export type CreatePartnershipInput = z.infer<typeof createPartnershipSchema>;
export type CreatePartnershipPayload = z.input<typeof createPartnershipSchema>;
export type UpdatePartnershipInput = z.infer<typeof updatePartnershipSchema>;
export type PartnershipUnionPayload = z.input<typeof partnershipUnionSchema>;
