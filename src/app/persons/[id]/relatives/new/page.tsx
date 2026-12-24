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
import { candidateHref } from "@/lib/parent-child/candidates";
import { getRelatives } from "@/lib/parent-child/queries";
import { newRelativePath, relativeRoleSchema, type RelativeRole } from "@/lib/parent-child/role";
import { findCandidates } from "@/lib/persons/candidates";
import { getDisplayName } from "@/lib/persons/display-name";
import { toPersonListItem } from "@/lib/persons/dto";
import { toUrlSearchParams } from "@/lib/persons/list-query";
import { getPerson } from "@/lib/persons/queries";

type NewRelativePageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Excludes the person and those already linked in that role. */
async function findRelativeCandidates(
  personId: string,
  role: RelativeRole,
  search: URLSearchParams,
) {
  const { parents, children } = await getRelatives(personId);
  const linked = role === "parent" ? parents : children;
  const result = await findCandidates({
    search,
    excludeIds: [personId, ...linked.map((relative) => relative.person.id)],
    href: (q, page) => candidateHref(personId, role, q, page),
  });
  if (result.status === "outOfRange") redirect(result.lastPageHref);
  return result;
}

export default async function NewRelativePage({ params, searchParams }: NewRelativePageProps) {
  if (!(await getSession())) return <SessionRequired />;

  const { id } = await params;
  const search = toUrlSearchParams(await searchParams);
  const role = relativeRoleSchema.safeParse(search.get("role"));
  const person = role.success ? await getPerson(id) : null;
  if (!role.success || !person) notFound();

  const { items, q, page, totalPages, currentHref, previousHref, nextHref } =
    await findRelativeCandidates(id, role.data, search);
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
