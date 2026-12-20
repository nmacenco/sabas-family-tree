// src/components/persons/person-list.tsx
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { PersonListItem } from "@/lib/persons/dto";
import { PersonName } from "./person-name";

type PersonListProps = { items: readonly PersonListItem[] };

function Lifespan({ birthYear, deathYear }: Pick<PersonListItem, "birthYear" | "deathYear">) {
  const t = useTranslations("persons.list");
  if (!birthYear && !deathYear) return null;
  return (
    <span className="text-sm text-muted-foreground">
      {t("lifespan", { birth: birthYear ?? "?", death: deathYear ?? "" })}
    </span>
  );
}

export function PersonList({ items }: PersonListProps) {
  const t = useTranslations("persons.list");
  return (
    <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={`/persons/${item.id}`}
            className="flex min-h-12 flex-wrap items-baseline justify-between gap-2 px-4 py-3 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span className="font-medium text-foreground">
              <PersonName name={item.name} isDoubtful={item.isDoubtful} />
              {item.inTree ? null : (
                <span className="ml-2 text-xs text-muted-foreground">{t("externalBadge")}</span>
              )}
            </span>
            <Lifespan birthYear={item.birthYear} deathYear={item.deathYear} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
