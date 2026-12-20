// src/components/persons/person-name.tsx
import { useTranslations } from "next-intl";
import type { DisplayName } from "@/lib/persons/display-name";

export function PersonName({ name, isDoubtful }: DisplayName) {
  const t = useTranslations("persons.displayName");
  return (
    <>
      {name ?? <span className="italic">{t("unknown")}</span>}
      {isDoubtful ? <span className="text-muted-foreground"> {t("doubtfulMark")}</span> : null}
    </>
  );
}
