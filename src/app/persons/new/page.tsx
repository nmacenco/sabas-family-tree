// src/app/persons/new/page.tsx
import { getTranslations } from "next-intl/server";
import { PersonForm } from "@/components/persons/person-form";
import { SessionRequired } from "@/components/persons/session-required";
import { getSession } from "@/lib/auth";
import { EMPTY_PERSON_FORM } from "@/lib/persons/form-values";
import { toUrlSearchParams } from "@/lib/persons/list-query";

type NewPersonPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function NewPersonPage({ searchParams }: NewPersonPageProps) {
  if (!(await getSession())) return <SessionRequired />;
  // `?inTree=false` comes from "new external person" when adding a partner.
  const isExternal = toUrlSearchParams(await searchParams).get("inTree") === "false";
  const t = await getTranslations("persons.form");
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("createTitle")}</h1>
      <PersonForm
        initialValues={isExternal ? { ...EMPTY_PERSON_FORM, inTree: false } : EMPTY_PERSON_FORM}
        cancelHref="/persons"
      />
    </main>
  );
}
