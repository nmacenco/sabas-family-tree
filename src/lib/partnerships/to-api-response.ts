// src/lib/partnerships/to-api-response.ts
// Edge mapper: partnership domain errors → API taxonomy (AGENTS.md > Error taxonomy).
// Security edge: 100% coverage enforced in vitest.config.ts.
import { apiError, apiValidationError } from "@/lib/api-helpers";
import { personErrorResponse } from "@/lib/persons/to-api-response";
import { PartnershipDuplicateError, PartnershipRuleError } from "./errors";

export function partnershipErrorResponse(err: unknown): Response {
  if (err instanceof PartnershipDuplicateError) {
    return apiError("DUPLICATE", "Partnership already exists", 409);
  }
  if (err instanceof PartnershipRuleError) {
    return apiValidationError([err.issue]);
  }
  // Missing persons and database errors (a racing duplicate hits the unique index: 23505).
  return personErrorResponse(err);
}
