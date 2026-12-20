// src/app/persons/[id]/not-found.tsx
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { LinkButton } from "@/components/ui/link-button";

export default function PersonNotFound() {
  const t = useTranslations("persons.detail");
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 sm:p-8">
      <Alert tone="warning">{t("notFound")}</Alert>
      <LinkButton href="/persons" variant="secondary" className="self-start">
        {t("back")}
      </LinkButton>
    </main>
  );
}
