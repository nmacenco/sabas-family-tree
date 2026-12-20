// src/lib/parent-child/role.ts
// Role of the relative being shown or added, seen from the person whose page is open.
import { z } from "zod/v4";
import type { ParentEdge } from "./rules";

export const relativeRoleSchema = z.enum(["parent", "child"]);
export type RelativeRole = z.infer<typeof relativeRoleSchema>;

export function newRelativePath(personId: string): string {
  return `/persons/${personId}/relatives/new`;
}

/** Direction of the link between the open person and the chosen relative. */
export function toParentEdge(personId: string, relativeId: string, role: RelativeRole): ParentEdge {
  return role === "parent"
    ? { childId: personId, parentId: relativeId }
    : { childId: relativeId, parentId: personId };
}
