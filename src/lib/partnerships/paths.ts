// src/lib/partnerships/paths.ts
// Routes of the partnership pages, shared by the person page and the new-partnership page.

export function newPartnershipPath(personId: string): string {
  return `/persons/${personId}/partnerships/new`;
}

export function editPartnershipPath(personId: string, partnershipId: string): string {
  return `/persons/${personId}/partnerships/${partnershipId}/edit`;
}

/** Candidate page link: keeps the search; page 1 is omitted. */
export function newPartnershipHref(personId: string, q: string | undefined, page: number): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `${newPartnershipPath(personId)}?${search}` : newPartnershipPath(personId);
}

/** New-person form with "external to the tree" already chosen. */
export const NEW_EXTERNAL_PERSON_PATH = "/persons/new?inTree=false";
