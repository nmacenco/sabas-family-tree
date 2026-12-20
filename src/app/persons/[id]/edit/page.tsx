// src/app/persons/[id]/edit/page.tsx
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PersonForm } from "@/components/persons/person-form";
import { SessionRequired } from "@/components/persons/session-required";
import { getSession } from "@/lib/auth";
import { toPersonDto } from "@/lib/persons/dto";
import { toPersonFormValues } from "@/lib/persons/form-values";
import { getPerson } from "@/lib/persons/queries";

type EditPersonPageProps = { params: Promise<{ id: string }> };

export default async function EditPersonPage({ params }: EditPersonPageProps) {
  if (!(await getSession())) return <SessionRequired />;

  const { id } = await params;
  const row = await getPerson(id);
  if (!row) notFound();
  const t = await getTranslations("persons.form");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("editTitle")}</h1>
      <PersonForm
        personId={id}
        initialValues={toPersonFormValues(toPersonDto(row))}
        cancelHref={`/persons/${id}`}
      />
    </main>
  );
}
