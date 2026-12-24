// src/lib/partnerships/errors.ts
// Domain errors of partnerships. A missing person is a PersonNotFoundError.
import type { RuleIssue } from "@/lib/persons/rules";

export class PartnershipNotFoundError extends Error {
  constructor(readonly partnershipId: string) {
    super(`Partnership ${partnershipId} not found`);
    this.name = "PartnershipNotFoundError";
  }
}

export class PartnershipDuplicateError extends Error {
  constructor() {
    super("The persons already have an active partnership");
    this.name = "PartnershipDuplicateError";
  }
}

/** The union breaks a rule: its own dates (PATCH, once merged) or the lives of its members. */
export class PartnershipRuleError extends Error {
  constructor(readonly issues: RuleIssue[]) {
    super("Partnership breaks a rule");
    this.name = "PartnershipRuleError";
  }
}
