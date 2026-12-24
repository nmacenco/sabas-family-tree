// src/app/api/v1/parent-child/route.ts
import { apiCreated, apiValidationError, withAuth } from "@/lib/api-helpers";
import { toParentChildDto } from "@/lib/parent-child/dto";
import { createParentChild } from "@/lib/parent-child/queries";
import { parentChildErrorResponse } from "@/lib/parent-child/to-api-response";
import { createParentChildSchema } from "@/lib/parent-child/validators";
import { readJsonBody } from "@/lib/request-body";

export const POST = withAuth(async (session, req: Request) => {
  const parsed = createParentChildSchema.safeParse(await readJsonBody(req));
  if (!parsed.success) return apiValidationError(parsed.error.issues);
  try {
    const row = await createParentChild(parsed.data, session.user.id);
    return apiCreated(toParentChildDto(row));
  } catch (err) {
    return parentChildErrorResponse(err);
  }
});
