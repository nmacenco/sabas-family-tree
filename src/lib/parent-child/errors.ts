// src/lib/parent-child/errors.ts
// Domain errors of parent_child links. A missing person is a PersonNotFoundError.
import type { LinkValidationKey } from "./validation-keys";

export class ParentChildNotFoundError extends Error {
  constructor(readonly linkId: string) {
    super(`Link ${linkId} not found`);
    this.name = "ParentChildNotFoundError";
  }
}

export class ParentChildDuplicateError extends Error {
  constructor() {
    super("The persons already have an active link");
    this.name = "ParentChildDuplicateError";
  }
}

/** The link would break an integrity rule of the tree. */
export class ParentChildRuleError extends Error {
  constructor(readonly key: LinkValidationKey) {
    super(`Link breaks a tree rule: ${key}`);
    this.name = "ParentChildRuleError";
  }
}
