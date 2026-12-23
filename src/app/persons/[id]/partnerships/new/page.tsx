// src/app/persons/[id]/partnerships/new/page.tsx
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LinkPartnerForm } from "@/components/partnerships/link-partner-form";
import { PersonName } from "@/components/persons/person-name";
import { PersonSearch } from "@/components/persons/person-search";
import { SessionRequired } from "@/components/persons/session-required";
import { Alert } from "@/components/ui/alert";
import { LinkButton } from "@/components/ui/link-button";
import { Pagination } from "@/components/ui/pagination";
import { getSession } from "@/lib/auth";
import {
  NEW_EXTERNAL_PERSON_PATH,
  newPartnershipHref,
  newPartnershipPath,
} from "@/lib/partnerships/paths";
import { getPartnerships } from "@/lib/partnerships/queries";
import { findCandidates } from "@/lib/persons/candidates";
import { getDisplayName } from "@/lib/persons/display-name";
import { toPersonListItem } from "@/lib/persons/dto";
import { toUrlSearchParams } from "@/lib/persons/list-query";
import { getPerson } from "@/lib/persons/queries";

type NewPartnershipPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Excludes the person and its active partners. */
async function findPartnerCandidates(personId: string, search: URLSearchParams) {
  const partners = await getPartnerships(personId);
  const result = await findCandidates({
    search,
    excludeIds: [personId, ...partners.map((partner) => partner.person.id)],
    href: (q, page) => newPartnershipHref(personId, q, page),
  });
  if (result.status === "outOfRange") redirect(result.lastPageHref);
  return result;
}

export default async function NewPartnershipPage({
  params,
  searchParams,
}: NewPartnershipPageProps) {
  if (!(await getSession())) return <SessionRequired />;

  const { id } = await params;
  const person = await getPerson(id);
  if (!person) notFound();

  const search = toUrlSearchParams(await searchParams);
  const { items, q, page, totalPages, currentHref, previousHref, nextHref } =
    await findPartnerCandidates(id, search);
  const tPagination = await getTranslations("common.pagination");
  const t = await getTranslations("partnerships");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("newTitle")}</h1>
        <p className="text-muted-foreground">
          {t("partnerOf")} <PersonName {...getDisplayName(person)} />
        </p>
      </header>
      <Alert className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p>{t("form.notRegistered")}</p>
        <LinkButton href={NEW_EXTERNAL_PERSON_PATH} variant="secondary" className="shrink-0">
          {t("form.newExternalPerson")}
        </LinkButton>
      </Alert>
      <PersonSearch action={newPartnershipPath(id)} defaultQuery={q ?? ""} />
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
          <LinkButton href={`/persons/${id}`} variant="secondary" className="self-start">
            {t("form.cancel")}
          </LinkButton>
        </Alert>
      ) : (
        <LinkPartnerForm key={currentHref} personId={id} candidates={items.map(toPersonListItem)} />
      )}
    </main>
  );
}
