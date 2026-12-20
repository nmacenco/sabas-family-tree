// src/app/api/v1/persons/route.ts
import {
  apiCreated,
  apiSuccess,
  apiValidationError,
  parsePagination,
  withAuth,
} from "@/lib/api-helpers";
import { toPersonDto } from "@/lib/persons/dto";
import { parseListPersonsQuery } from "@/lib/persons/list-query";
import { createPerson, listPersons } from "@/lib/persons/queries";
import { personErrorResponse } from "@/lib/persons/to-api-response";
import { createPersonSchema } from "@/lib/persons/validators";
import { readJsonBody } from "@/lib/request-body";

export const GET = withAuth(async (_session, req: Request) => {
  const url = new URL(req.url);
  const query = parseListPersonsQuery(url.searchParams);
  if (!query.success) return apiValidationError(query.error.issues);
  const { page, limit, offset } = parsePagination(url);
  try {
    const { items, total } = await listPersons({ ...query.data, limit, offset });
    return apiSuccess({ items, page, limit, total });
  } catch (err) {
    return personErrorResponse(err);
  }
});

export const POST = withAuth(async (session, req: Request) => {
  const parsed = createPersonSchema.safeParse(await readJsonBody(req));
  if (!parsed.success) return apiValidationError(parsed.error.issues);
  try {
    const row = await createPerson(parsed.data, session.user.id);
    return apiCreated(toPersonDto(row));
  } catch (err) {
    return personErrorResponse(err);
  }
});
