// src/components/persons/session-required.tsx
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";

export function SessionRequired() {
  const t = useTranslations("common.errors");
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <Alert tone="warning">{t("sessionRequired")}</Alert>
    </main>
  );
}
