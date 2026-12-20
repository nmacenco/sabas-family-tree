// src/components/persons/person-lifespan.tsx
import { useTranslations } from "next-intl";
import type { PersonListItem } from "@/lib/persons/dto";

type PersonLifespanProps = Pick<PersonListItem, "birthYear" | "deathYear">;

export function PersonLifespan({ birthYear, deathYear }: PersonLifespanProps) {
  const t = useTranslations("persons.list");
  if (!birthYear && !deathYear) return null;
  return (
    <span className="text-sm text-muted-foreground">
      {t("lifespan", { birth: birthYear ?? "?", death: deathYear ?? "" })}
    </span>
  );
}
