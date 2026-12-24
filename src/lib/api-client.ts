// src/lib/api-client.ts
// Shared by the browser clients of /api/v1/*: the error envelope is external input.
import { z } from "zod/v4";

const errorSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    code: z.string(),
    issues: z
      .array(z.object({ path: z.array(z.union([z.string(), z.number()])), message: z.string() }))
      .optional(),
  }),
});

/** Client-only code for a request that never reached the API (offline, DNS…). */
export const NETWORK_ERROR = "NETWORK_ERROR";

export async function readApiError(res: Response): Promise<z.infer<typeof errorSchema>["error"]> {
  const parsed = errorSchema.safeParse(await res.json().catch(() => null));
  return parsed.success ? parsed.data.error : { code: "SERVER_ERROR" };
}
