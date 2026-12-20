// src/app/persons/[id]/relatives/new/page.tsx
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LinkRelativeForm } from "@/components/parent-child/link-relative-form";
import { PersonName } from "@/components/persons/person-name";
import { PersonSearch } from "@/components/persons/person-search";
import { SessionRequired } from "@/components/persons/session-required";
import { Alert } from "@/components/ui/alert";
import { LinkButton } from "@/components/ui/link-button";
import { Pagination } from "@/components/ui/pagination";
import { getSession } from "@/lib/auth";
import { candidateHref, candidatePagination } from "@/lib/parent-child/candidates";
import { getRelatives } from "@/lib/parent-child/queries";
import { newRelativePath, relativeRoleSchema, type RelativeRole } from "@/lib/parent-child/role";
import { getDisplayName } from "@/lib/persons/display-name";
import { toPersonListItem } from "@/lib/persons/dto";
import { parseListPersonsQuery, toUrlSearchParams } from "@/lib/persons/list-query";
import { getPerson, listPersons } from "@/lib/persons/queries";

type NewRelativePageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** An invalid search falls back to no filter, as in the person list. */
function searchText(params: URLSearchParams): string | undefined {
  const parsed = parseListPersonsQuery(params);
  return parsed.success ? parsed.data.q : undefined;
}

/** Tree members and external spouses, minus the person and those already linked in that role. */
async function findCandidates(personId: string, role: RelativeRole, search: URLSearchParams) {
  const q = searchText(search);
  const { page, limit, offset } = candidatePagination(search);
  const { parents, children } = await getRelatives(personId);
  const linked = role === "parent" ? parents : children;
  const { items, total } = await listPersons({
    q,
    excludeIds: [personId, ...linked.map((relative) => relative.person.id)],
    limit,
    offset,
  });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const href = (target: number) => candidateHref(personId, role, q, target);
  if (page > totalPages) redirect(href(totalPages));
  return {
    items,
    q,
    page,
    totalPages,
    currentHref: href(page),
    previousHref: page > 1 ? href(page - 1) : null,
    nextHref: page < totalPages ? href(page + 1) : null,
  };
}

export default async function NewRelativePage({ params, searchParams }: NewRelativePageProps) {
  if (!(await getSession())) return <SessionRequired />;

  const { id } = await params;
  const search = toUrlSearchParams(await searchParams);
  const role = relativeRoleSchema.safeParse(search.get("role"));
  const person = role.success ? await getPerson(id) : null;
  if (!role.success || !person) notFound();

  const { items, q, page, totalPages, currentHref, previousHref, nextHref } = await findCandidates(
    id,
    role.data,
    search,
  );
  const tPagination = await getTranslations("common.pagination");
  const t = await getTranslations("parentChild");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {t(`${role.data}.newTitle`)}
        </h1>
        <p className="text-muted-foreground">
          {t("form.relativeOf")} <PersonName {...getDisplayName(person)} />
        </p>
      </header>
      <PersonSearch
        action={newRelativePath(id)}
        defaultQuery={q ?? ""}
        hiddenParams={{ role: role.data }}
      />
      {totalPages > 1 ? (
        <Pagination
          label={tPagination("label")}
          status={tPagination("status", { page, totalPages })}
          previousLabel={tPagination("previous")}
          nextLabel={tPagination("next")}
          previousHref={previousHref}
          nextHref={nextHref}
        />
      ) : null}
      {items.length === 0 ? (
        <Alert className="flex flex-col gap-3">
          <p>{q ? t("form.noMatches", { q }) : t("form.noCandidates")}</p>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/persons/new">{t("form.newPerson")}</LinkButton>
            <LinkButton href={`/persons/${id}`} variant="secondary">
              {t("form.cancel")}
            </LinkButton>
          </div>
        </Alert>
      ) : (
        <LinkRelativeForm
          key={currentHref}
          personId={id}
          role={role.data}
          candidates={items.map(toPersonListItem)}
        />
      )}
    </main>
  );
}
