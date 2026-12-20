import { parsePagination } from "@/lib/api-helpers";
import { newRelativePath, type RelativeRole } from "./role";

export function candidatePagination(search: URLSearchParams) {
  const url = new URL("http://localhost");
  url.searchParams.set("page", search.get("page") ?? "1");
  return parsePagination(url);
}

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
