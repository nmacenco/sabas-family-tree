// src/app/api/v1/parent-child/[id]/route.ts
import { apiNoContent, withAuth } from "@/lib/api-helpers";
import { softDeleteParentChild } from "@/lib/parent-child/queries";
import { parentChildErrorResponse } from "@/lib/parent-child/to-api-response";

type ParentChildRouteContext = { params: Promise<{ id: string }> };

export const DELETE = withAuth(async (_session, _req: Request, ctx: ParentChildRouteContext) => {
  const { id } = await ctx.params;
  try {
    await softDeleteParentChild(id);
    return apiNoContent();
  } catch (err) {
    return parentChildErrorResponse(err);
  }
});
