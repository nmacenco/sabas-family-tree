// src/app/persons/loading.tsx
import { useTranslations } from "next-intl";

export default function PersonsLoading() {
  const t = useTranslations("common");
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <p role="status" className="text-muted-foreground">
        {t("loading")}
      </p>
    </main>
  );
}
