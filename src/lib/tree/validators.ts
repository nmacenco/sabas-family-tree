// src/lib/tree/validators.ts
// Zod contracts of GET /api/v1/tree/descendants: its query on the server, its body in the
// browser (external input for the client).
import { z } from "zod/v4";
import { DATE_PRECISION, PARENT_CHILD_KIND } from "@/db/schema/enums";

export const descendantsQuerySchema = z.object({ personId: z.uuid() });

const partialDateSchema = z.object({
  date: z.string().nullable(),
  precision: z.enum(DATE_PRECISION),
});

const treePersonSchema = z.object({
  id: z.string().min(1),
  name: z.string().nullable(),
  isDoubtful: z.boolean(),
  birthYear: z.string().nullable(),
  deathYear: z.string().nullable(),
  inTree: z.boolean(),
  details: z.object({
    birth: partialDateSchema,
    birthNote: z.string().nullable(),
    birthPlace: z.string().nullable(),
    death: partialDateSchema,
    deathNote: z.string().nullable(),
    deathPlace: z.string().nullable(),
  }),
  childCount: z.number().int().nonnegative(),
});

export const treeGraphSchema = z.object({
  persons: z.record(z.string(), treePersonSchema),
  parentLinks: z.array(
    z.object({
      childId: z.string().min(1),
      parentId: z.string().min(1),
      kind: z.enum(PARENT_CHILD_KIND),
    }),
  ),
  unions: z.array(
    z.object({
      id: z.string().min(1),
      personAId: z.string().min(1),
      personBId: z.string().min(1),
      startDate: z.string().nullable(),
      hasEnded: z.boolean(),
    }),
  ),
});
