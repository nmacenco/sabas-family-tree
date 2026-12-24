// src/app/api/v1/partnerships/[id]/route.ts
import { apiNoContent, apiSuccess, apiValidationError, withAuth } from "@/lib/api-helpers";
import { toPartnershipDto } from "@/lib/partnerships/dto";
import { softDeletePartnership, updatePartnership } from "@/lib/partnerships/queries";
import { partnershipErrorResponse } from "@/lib/partnerships/to-api-response";
import { updatePartnershipSchema } from "@/lib/partnerships/validators";
import { readJsonBody } from "@/lib/request-body";

type PartnershipRouteContext = { params: Promise<{ id: string }> };

export const PATCH = withAuth(async (_session, req: Request, ctx: PartnershipRouteContext) => {
  const { id } = await ctx.params;
  const parsed = updatePartnershipSchema.safeParse(await readJsonBody(req));
  if (!parsed.success) return apiValidationError(parsed.error.issues);
  try {
    const row = await updatePartnership(id, parsed.data);
    return apiSuccess(toPartnershipDto(row));
  } catch (err) {
    return partnershipErrorResponse(err);
  }
});

export const DELETE = withAuth(async (_session, _req: Request, ctx: PartnershipRouteContext) => {
  const { id } = await ctx.params;
  try {
    await softDeletePartnership(id);
    return apiNoContent();
  } catch (err) {
    return partnershipErrorResponse(err);
  }
});
