// src/lib/partnerships/errors.ts
// Domain errors of partnerships. A missing person is a PersonNotFoundError.
import type { RuleIssue } from "@/lib/persons/rules";

export class PartnershipDuplicateError extends Error {
  constructor() {
    super("The persons already have an active partnership");
    this.name = "PartnershipDuplicateError";
  }
}

/** The union contradicts the life dates of a member. */
export class PartnershipRuleError extends Error {
  constructor(readonly issue: RuleIssue) {
    super(`Partnership breaks a rule: ${issue.message}`);
    this.name = "PartnershipRuleError";
  }
}
