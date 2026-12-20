// src/lib/parent-child/to-api-response.ts
// Edge mapper: parent_child domain errors → API taxonomy (AGENTS.md > Error taxonomy).
// Security edge: 100% coverage enforced in vitest.config.ts.
import { apiError, apiValidationError } from "@/lib/api-helpers";
import { personErrorResponse } from "@/lib/persons/to-api-response";
import {
  ParentChildDuplicateError,
  ParentChildNotFoundError,
  ParentChildRuleError,
} from "./errors";

export function parentChildErrorResponse(err: unknown): Response {
  if (err instanceof ParentChildNotFoundError) {
    return apiError("NOT_FOUND", "Link not found", 404);
  }
  if (err instanceof ParentChildDuplicateError) {
    return apiError("DUPLICATE", "Link already exists", 409);
  }
  if (err instanceof ParentChildRuleError) {
    return apiValidationError([{ path: ["parentId"], message: err.key }]);
  }
  // Missing persons and database errors.
  return personErrorResponse(err);
}
