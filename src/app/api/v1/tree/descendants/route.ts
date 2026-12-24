// src/app/api/v1/tree/descendants/route.ts
import { apiError, apiSuccess, apiValidationError, withAuth } from "@/lib/api-helpers";
import { mapDbError } from "@/lib/db-error";
import { getDescendantsStep } from "@/lib/tree/queries";
import { descendantsQuerySchema } from "@/lib/tree/validators";

/** One generation of descendants of a person, for the canvas. Reading also needs a session. */
export const GET = withAuth(async (_session, req: Request) => {
  const parsed = descendantsQuerySchema.safeParse({
    personId: new URL(req.url).searchParams.get("personId") ?? undefined,
  });
  if (!parsed.success) return apiValidationError(parsed.error.issues);
  const { personId } = parsed.data;
  try {
    const graph = await getDescendantsStep([personId]);
    if (!graph.persons[personId]) return apiError("NOT_FOUND", "Person not found", 404);
    return apiSuccess(graph);
  } catch (err) {
    return mapDbError(err);
  }
});
