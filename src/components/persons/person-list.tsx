// src/components/persons/person-list.tsx
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { PersonListItem } from "@/lib/persons/dto";
import { PersonLifespan } from "./person-lifespan";
import { PersonName } from "./person-name";

type PersonListProps = {
  items: readonly PersonListItem[];
  /** Where each row leads; the profile by default. */
  hrefFor?: (personId: string) => string;
};

const profileHref = (personId: string) => `/persons/${personId}`;

export function PersonList({ items, hrefFor = profileHref }: PersonListProps) {
  const t = useTranslations("persons.list");
  return (
    <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={hrefFor(item.id)}
            className="flex min-h-12 flex-wrap items-baseline justify-between gap-2 px-4 py-3 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span className="font-medium text-foreground">
              <PersonName name={item.name} isDoubtful={item.isDoubtful} />
              {item.inTree ? null : (
                <span className="ml-2 text-xs text-muted-foreground">{t("externalBadge")}</span>
              )}
            </span>
            <PersonLifespan birthYear={item.birthYear} deathYear={item.deathYear} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
