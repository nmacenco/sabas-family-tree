// src/lib/persons/list-query.ts
// Query-string contract of the person list (`?q=&inTree=`). Pagination uses parsePagination.
import { z } from "zod/v4";

export const SEARCH_MAX_LENGTH = 100;

export const listPersonsQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(SEARCH_MAX_LENGTH)
    .optional()
    .transform((value) => value || undefined),
  inTree: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
});

export type ListPersonsQuery = z.infer<typeof listPersonsQuerySchema>;

export const DEFAULT_LIST_PERSONS_QUERY: ListPersonsQuery = { q: undefined, inTree: true };

export function parseListPersonsQuery(params: URLSearchParams) {
  return listPersonsQuerySchema.safeParse({
    q: params.get("q") ?? undefined,
    inTree: params.get("inTree") ?? undefined,
  });
}

/** Page `searchParams` (record) → URLSearchParams; repeated keys keep their first value. */
export function toUrlSearchParams(
  record: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first !== undefined) params.set(key, first);
  }
  return params;
}

/** Escapes LIKE wildcards so a search for "50%" matches the literal text. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** Non-default filters that a new search must keep (hidden inputs of the search form). */
export function keptFilterParams({ inTree }: ListPersonsQuery): Record<string, string> {
  return inTree ? {} : { inTree: "false" };
}

/** Href of a list page keeping the current filters; page 1 and default filters are omitted. */
export function buildListHref(query: ListPersonsQuery, page: number): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (!query.inTree) params.set("inTree", "false");
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/persons?${search}` : "/persons";
}
