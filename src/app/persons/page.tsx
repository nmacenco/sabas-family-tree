// src/app/persons/page.tsx
import { getTranslations } from "next-intl/server";
import { PersonList } from "@/components/persons/person-list";
import { PersonSearch } from "@/components/persons/person-search";
import { SessionRequired } from "@/components/persons/session-required";
import { Alert } from "@/components/ui/alert";
import { LinkButton } from "@/components/ui/link-button";
import { Pagination } from "@/components/ui/pagination";
import { parsePagination } from "@/lib/api-helpers";
import { getSession } from "@/lib/auth";
import { toPersonListItem } from "@/lib/persons/dto";
import {
  buildListHref,
  DEFAULT_LIST_PERSONS_QUERY,
  keptFilterParams,
  parseListPersonsQuery,
  toUrlSearchParams,
} from "@/lib/persons/list-query";
import { listPersons } from "@/lib/persons/queries";

type PersonsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function PersonsPage({ searchParams }: PersonsPageProps) {
  if (!(await getSession())) return <SessionRequired />;

  const t = await getTranslations("persons.list");
  const tPagination = await getTranslations("common.pagination");
  const params = toUrlSearchParams(await searchParams);
  const parsed = parseListPersonsQuery(params);
  // A hand-edited, invalid query string falls back to the default list instead of an error page.
  const query = parsed.success ? parsed.data : DEFAULT_LIST_PERSONS_QUERY;
  // parsePagination reads a URL; the host is irrelevant.
  const { page, limit, offset } = parsePagination(new URL(`/?${params}`, "http://localhost"));
  const { items, total } = await listPersons({ ...query, limit, offset });
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("title")}</h1>
        <LinkButton href="/persons/new">{t("newPerson")}</LinkButton>
      </header>
      <PersonSearch
        action="/persons"
        defaultQuery={query.q ?? ""}
        hiddenParams={keptFilterParams(query)}
      />
      <p className="text-sm text-muted-foreground">{t("count", { total })}</p>
      {items.length === 0 ? (
        <Alert className="flex flex-col gap-3">
          <p>{query.q ? t("emptySearch", { q: query.q }) : t("empty")}</p>
          {query.q ? null : (
            <LinkButton href="/persons/new" className="self-start">
              {t("emptyAction")}
            </LinkButton>
          )}
        </Alert>
      ) : (
        <PersonList items={items.map(toPersonListItem)} />
      )}
      {totalPages > 1 ? (
        <Pagination
          label={tPagination("label")}
          status={tPagination("status", { page, totalPages })}
          previousLabel={tPagination("previous")}
          nextLabel={tPagination("next")}
          previousHref={page > 1 ? buildListHref(query, page - 1) : null}
          nextHref={page < totalPages ? buildListHref(query, page + 1) : null}
        />
      ) : null}
    </main>
  );
}
