"use client";
// src/app/persons/error.tsx
// Error boundary of the persons section: no technical details (docs/design/ux.md > Estados).
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type PersonsErrorProps = { error: unknown; retry: () => void };

export default function PersonsError({ retry }: PersonsErrorProps) {
  const t = useTranslations("common.errors");
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 sm:p-8">
      <Alert tone="danger">{t("generic")}</Alert>
      <Button variant="secondary" className="self-start" onClick={retry}>
        {t("retry")}
      </Button>
    </main>
  );
}
