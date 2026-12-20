// src/lib/parent-child/validators.ts
// Zod contract of POST /api/v1/parent-child. `owner_id` always comes from the session.
import { z } from "zod/v4";
import { PARENT_CHILD_KIND } from "@/db/schema/enums";
import { LINK_VALIDATION } from "./validation-keys";

const personId = z
  .string({ error: LINK_VALIDATION.invalid })
  .trim()
  .min(1, { error: LINK_VALIDATION.invalid });

export const createParentChildSchema = z
  .strictObject({
    childId: personId,
    parentId: personId,
    kind: z.enum(PARENT_CHILD_KIND, { error: LINK_VALIDATION.invalid }),
  })
  .refine(({ childId, parentId }) => childId !== parentId, {
    path: ["parentId"],
    error: LINK_VALIDATION.selfLink,
  });

export type CreateParentChildInput = z.infer<typeof createParentChildSchema>;
