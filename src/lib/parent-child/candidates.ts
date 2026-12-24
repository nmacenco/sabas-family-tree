// src/lib/parent-child/candidates.ts
import { newRelativePath, type RelativeRole } from "./role";

export function candidateHref(
  personId: string,
  role: RelativeRole,
  q: string | undefined,
  page: number,
) {
  const params = new URLSearchParams({ role });
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  return `${newRelativePath(personId)}?${params}`;
}
