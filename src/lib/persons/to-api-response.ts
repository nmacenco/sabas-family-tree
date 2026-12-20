// src/lib/persons/to-api-response.ts
// Edge mapper: persons domain errors → API taxonomy (AGENTS.md > Error taxonomy).
// Security edge: 100% coverage enforced in vitest.config.ts.
import { apiError, apiValidationError } from "@/lib/api-helpers";
import { mapDbError } from "@/lib/db-error";
import { PersonHasRelationshipsError, PersonNotFoundError, PersonValidationError } from "./errors";

export function personErrorResponse(err: unknown): Response {
  if (err instanceof PersonNotFoundError) {
    return apiError("NOT_FOUND", "Person not found", 404);
  }
  if (err instanceof PersonValidationError) {
    return apiValidationError(err.issues);
  }
  if (err instanceof PersonHasRelationshipsError) {
    return apiError("HAS_RELATIONSHIPS", "Person has active relationships", 409);
  }
  return mapDbError(err);
}
