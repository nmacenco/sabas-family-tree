// src/app/api/v1/partnerships/route.ts
import { apiCreated, apiValidationError, withAuth } from "@/lib/api-helpers";
import { toPartnershipDto } from "@/lib/partnerships/dto";
import { createPartnership } from "@/lib/partnerships/queries";
import { partnershipErrorResponse } from "@/lib/partnerships/to-api-response";
import { createPartnershipSchema } from "@/lib/partnerships/validators";
import { readJsonBody } from "@/lib/request-body";

export const POST = withAuth(async (session, req: Request) => {
  const parsed = createPartnershipSchema.safeParse(await readJsonBody(req));
  if (!parsed.success) return apiValidationError(parsed.error.issues);
  try {
    const row = await createPartnership(parsed.data, session.user.id);
    return apiCreated(toPartnershipDto(row));
  } catch (err) {
    return partnershipErrorResponse(err);
  }
});
