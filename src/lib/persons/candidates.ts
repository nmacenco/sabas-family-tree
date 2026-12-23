// src/lib/persons/candidates.ts
// Paginated search of persons to link from another person's page. Each page supplies the
// persons to exclude and how to build its own links.
import { parsePagination } from "@/lib/api-helpers";
import type { PersonListRow } from "./dto";
import { parseListPersonsQuery } from "./list-query";
import { listPersons } from "./queries";

/** Href of a candidate page for a search text and page number. */
export type CandidateHref = (q: string | undefined, page: number) => string;

export type CandidateSearch = {
  search: URLSearchParams;
  excludeIds: readonly string[];
  href: CandidateHref;
};

export type CandidatePage =
  | { status: "outOfRange"; lastPageHref: string }
  | {
      status: "ok";
      items: PersonListRow[];
      q: string | undefined;
      page: number;
      totalPages: number;
      currentHref: string;
      previousHref: string | null;
      nextHref: string | null;
    };

/** Fixed page size: only `page` is read from the query string. */
export function candidatePagination(search: URLSearchParams) {
  const url = new URL("http://localhost");
  url.searchParams.set("page", search.get("page") ?? "1");
  return parsePagination(url);
}

/** An invalid search falls back to no filter, as in the person list. */
function searchText(search: URLSearchParams): string | undefined {
  const parsed = parseListPersonsQuery(search);
  return parsed.success ? parsed.data.q : undefined;
}

/** Tree members and external spouses, minus `excludeIds`. */
export async function findCandidates({
  search,
  excludeIds,
  href,
}: CandidateSearch): Promise<CandidatePage> {
  const q = searchText(search);
  const { page, limit, offset } = candidatePagination(search);
  const { items, total } = await listPersons({ q, excludeIds, limit, offset });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (page > totalPages) return { status: "outOfRange", lastPageHref: href(q, totalPages) };
  return {
    status: "ok",
    items,
    q,
    page,
    totalPages,
    currentHref: href(q, page),
    previousHref: page > 1 ? href(q, page - 1) : null,
    nextHref: page < totalPages ? href(q, page + 1) : null,
  };
}
