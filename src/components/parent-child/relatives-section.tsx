// src/components/parent-child/relatives-section.tsx
import Link from "next/link";
import { useTranslations } from "next-intl";
import { PersonLifespan } from "@/components/persons/person-lifespan";
import { PersonName } from "@/components/persons/person-name";
import { LinkButton } from "@/components/ui/link-button";
import type { RelativeItem } from "@/lib/parent-child/dto";
import { newRelativePath, type RelativeRole } from "@/lib/parent-child/role";
import { RemoveLinkButton } from "./remove-link-button";

type RelativesSectionProps = {
  personId: string;
  role: RelativeRole;
  items: readonly RelativeItem[];
};

export function RelativesSection({ personId, role, items }: RelativesSectionProps) {
  const t = useTranslations(`parentChild.${role}`);
  const tKind = useTranslations("parentChild.kind");
  const tName = useTranslations("persons.displayName");
  const titleId = `relatives-${role}`;
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg font-semibold text-foreground">
          {t("title")}
        </h2>
        <LinkButton href={`${newRelativePath(personId)}?role=${role}`} variant="secondary">
          {t("add")}
        </LinkButton>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
          {items.map(({ linkId, kind, person }) => (
            <li key={linkId} className="flex items-center gap-2 pr-4">
              <Link
                href={`/persons/${person.id}`}
                className="flex min-h-12 min-w-0 flex-1 flex-wrap items-baseline justify-between gap-2 px-4 py-3 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="font-medium text-foreground">
                  <PersonName name={person.name} isDoubtful={person.isDoubtful} />
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {tKind(kind)}
                  </span>
                </span>
                <PersonLifespan birthYear={person.birthYear} deathYear={person.deathYear} />
              </Link>
              <RemoveLinkButton linkId={linkId} personName={person.name ?? tName("unknown")} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
