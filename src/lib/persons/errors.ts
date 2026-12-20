// src/lib/persons/errors.ts
// Domain errors of persons. The edge maps them to the API taxonomy (to-api-response.ts).
import type { RuleIssue } from "./rules";

export class PersonNotFoundError extends Error {
  constructor(readonly personId: string) {
    super(`Person ${personId} not found`);
    this.name = "PersonNotFoundError";
  }
}

/** A PATCH that is only invalid once merged with the current record. */
export class PersonValidationError extends Error {
  constructor(readonly issues: RuleIssue[]) {
    super("Person violates cross-field rules");
    this.name = "PersonValidationError";
  }
}

/** Soft delete blocked: active parent_child or partnerships rows reference the person. */
export class PersonHasRelationshipsError extends Error {
  constructor(readonly personId: string) {
    super(`Person ${personId} has active relationships`);
    this.name = "PersonHasRelationshipsError";
  }
}
