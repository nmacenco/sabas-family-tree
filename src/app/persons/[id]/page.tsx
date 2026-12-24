// src/app/persons/[id]/page.tsx
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { RelativesSection } from "@/components/parent-child/relatives-section";
import { PartnershipsSection } from "@/components/partnerships/partnerships-section";
import { DeletePersonButton } from "@/components/persons/delete-person-button";
import { PersonDetails } from "@/components/persons/person-details";
import { PersonName } from "@/components/persons/person-name";
import { SessionRequired } from "@/components/persons/session-required";
import { LinkButton } from "@/components/ui/link-button";
import { getSession } from "@/lib/auth";
import { toRelativeItem } from "@/lib/parent-child/dto";
import { getRelatives } from "@/lib/parent-child/queries";
import { toPartnerItem } from "@/lib/partnerships/dto";
import { getPartnerships } from "@/lib/partnerships/queries";
import { getDisplayName } from "@/lib/persons/display-name";
import { toPersonDto } from "@/lib/persons/dto";
import { getPerson } from "@/lib/persons/queries";

type PersonPageProps = { params: Promise<{ id: string }> };

export default async function PersonPage({ params }: PersonPageProps) {
  if (!(await getSession())) return <SessionRequired />;

  const { id } = await params;
  const row = await getPerson(id);
  if (!row) notFound();
  const person = toPersonDto(row);
  const [{ parents, children }, partners] = await Promise.all([
    getRelatives(id),
    getPartnerships(id),
  ]);
  const t = await getTranslations("persons.detail");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-8">
      <LinkButton href="/persons" variant="secondary" className="self-start">
        {t("back")}
      </LinkButton>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          <PersonName {...getDisplayName(person)} />
        </h1>
        <div className="flex flex-wrap gap-3">
          <LinkButton href={`/persons/${person.id}/edit`}>{t("edit")}</LinkButton>
          <DeletePersonButton personId={person.id} />
        </div>
      </header>
      <PersonDetails person={person} />
      <RelativesSection personId={id} role="parent" items={parents.map(toRelativeItem)} />
      <PartnershipsSection personId={id} items={partners.map(toPartnerItem)} />
      <RelativesSection personId={id} role="child" items={children.map(toRelativeItem)} />
    </main>
  );
}
