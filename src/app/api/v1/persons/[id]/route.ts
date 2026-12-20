// src/app/api/v1/persons/[id]/route.ts
import {
  apiError,
  apiNoContent,
  apiSuccess,
  apiValidationError,
  withAuth,
} from "@/lib/api-helpers";
import { toPersonDto } from "@/lib/persons/dto";
import { getPerson, softDeletePerson, updatePerson } from "@/lib/persons/queries";
import { personErrorResponse } from "@/lib/persons/to-api-response";
import { updatePersonSchema } from "@/lib/persons/validators";
import { readJsonBody } from "@/lib/request-body";

type PersonRouteContext = { params: Promise<{ id: string }> };

export const GET = withAuth(async (_session, _req: Request, ctx: PersonRouteContext) => {
  const { id } = await ctx.params;
  try {
    const row = await getPerson(id);
    if (!row) return apiError("NOT_FOUND", "Person not found", 404);
    return apiSuccess(toPersonDto(row));
  } catch (err) {
    return personErrorResponse(err);
  }
});

export const PATCH = withAuth(async (_session, req: Request, ctx: PersonRouteContext) => {
  const { id } = await ctx.params;
  const parsed = updatePersonSchema.safeParse(await readJsonBody(req));
  if (!parsed.success) return apiValidationError(parsed.error.issues);
  try {
    const row = await updatePerson(id, parsed.data);
    return apiSuccess(toPersonDto(row));
  } catch (err) {
    return personErrorResponse(err);
  }
});

export const DELETE = withAuth(async (_session, _req: Request, ctx: PersonRouteContext) => {
  const { id } = await ctx.params;
  try {
    await softDeletePerson(id);
    return apiNoContent();
  } catch (err) {
    return personErrorResponse(err);
  }
});
