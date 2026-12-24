// src/components/parent-child/siblings-section.tsx
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { PersonLifespan } from "@/components/persons/person-lifespan";
import { PersonName } from "@/components/persons/person-name";
import type { RelativeItem, SiblingItem } from "@/lib/parent-child/dto";

type SiblingsSectionProps = {
  items: readonly SiblingItem[];
  /** The person's parents, to name the shared ones of a half sibling. */
  parents: readonly RelativeItem[];
};

/** Read-only: siblings are derived from parent links, so there is nothing to add or remove. */
export function SiblingsSection({ items, parents }: SiblingsSectionProps) {
  const t = useTranslations("siblings");
  const tName = useTranslations("persons.displayName");
  const format = useFormatter();
  const titleId = "siblings-title";

  function sharedParentNames(ids: readonly string[]): string {
    const names = parents
      .filter(({ person }) => ids.includes(person.id))
      .map(({ person }) => person.name ?? tName("unknown"));
    return format.list(names, { type: "conjunction" });
  }

  function emptyMessage(): string {
    return parents.length === 0 ? t("noParents") : t("empty");
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h2 id={titleId} className="text-lg font-semibold text-foreground">
        {t("title")}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyMessage()}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
          {items.map(({ person, kind, sharedParentIds }) => (
            <li key={person.id}>
              <Link
                href={`/persons/${person.id}`}
                className="flex min-h-12 flex-wrap items-baseline justify-between gap-2 px-4 py-3 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="font-medium text-foreground">
                  <PersonName name={person.name} isDoubtful={person.isDoubtful} />
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {t(`kind.${kind}`)}
                  </span>
                  {kind === "half" && (
                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                      {t("via", { names: sharedParentNames(sharedParentIds) })}
                    </span>
                  )}
                </span>
                <PersonLifespan birthYear={person.birthYear} deathYear={person.deathYear} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
