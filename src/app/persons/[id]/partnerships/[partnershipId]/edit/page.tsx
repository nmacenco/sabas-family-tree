// src/app/persons/[id]/partnerships/[partnershipId]/edit/page.tsx
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { EditPartnershipForm } from "@/components/partnerships/edit-partnership-form";
import { PersonName } from "@/components/persons/person-name";
import { SessionRequired } from "@/components/persons/session-required";
import { Alert } from "@/components/ui/alert";
import { getSession } from "@/lib/auth";
import { toPartnershipFormValues } from "@/lib/partnerships/form-values";
import { getPartnershipOfPerson } from "@/lib/partnerships/queries";
import { getDisplayName } from "@/lib/persons/display-name";
import { getPerson } from "@/lib/persons/queries";

type EditPartnershipPageProps = { params: Promise<{ id: string; partnershipId: string }> };

export default async function EditPartnershipPage({ params }: EditPartnershipPageProps) {
  if (!(await getSession())) return <SessionRequired />;

  const { id, partnershipId } = await params;
  // 404 too when the union exists but does not belong to this person.
  const [person, union] = await Promise.all([
    getPerson(id),
    getPartnershipOfPerson(partnershipId, id),
  ]);
  if (!person || !union) notFound();
  const t = await getTranslations("partnerships");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("editTitle")}</h1>
        <p className="text-muted-foreground">
          {t("partnerOf")} <PersonName {...getDisplayName(person)} />
        </p>
        <p className="text-muted-foreground">
          {t("partner")} <PersonName {...getDisplayName(union.person)} />
        </p>
      </header>
      <Alert>{t("form.membersFixed")}</Alert>
      <EditPartnershipForm
        personId={id}
        partnershipId={partnershipId}
        initialValues={toPartnershipFormValues(union)}
      />
    </main>
  );
}
