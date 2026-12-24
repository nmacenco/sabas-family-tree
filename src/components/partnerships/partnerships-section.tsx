// src/components/partnerships/partnerships-section.tsx
import Link from "next/link";
import { useTranslations } from "next-intl";
import { PersonLifespan } from "@/components/persons/person-lifespan";
import { PersonName } from "@/components/persons/person-name";
import { LinkButton } from "@/components/ui/link-button";
import type { PartnerItem } from "@/lib/partnerships/dto";
import { editPartnershipPath, newPartnershipPath } from "@/lib/partnerships/paths";
import { RemovePartnershipButton } from "./remove-partnership-button";
import { UnionDates } from "./union-dates";

type PartnershipsSectionProps = { personId: string; items: readonly PartnerItem[] };

export function PartnershipsSection({ personId, items }: PartnershipsSectionProps) {
  const t = useTranslations("partnerships");
  const tName = useTranslations("persons.displayName");
  const titleId = "partnerships-title";
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg font-semibold text-foreground">
          {t("title")}
        </h2>
        <LinkButton href={newPartnershipPath(personId)} variant="secondary">
          {t("add")}
        </LinkButton>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
          {items.map((item) => (
            <li key={item.partnershipId} className="flex flex-col">
              <Link
                href={`/persons/${item.partner.id}`}
                className="flex min-h-12 flex-wrap items-baseline justify-between gap-2 px-4 py-3 font-medium text-foreground hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                <PersonName name={item.partner.name} isDoubtful={item.partner.isDoubtful} />
                <PersonLifespan
                  birthYear={item.partner.birthYear}
                  deathYear={item.partner.deathYear}
                />
              </Link>
              <UnionDates item={item} />
              <div className="flex flex-wrap gap-2 px-4 pb-3">
                <LinkButton
                  href={editPartnershipPath(personId, item.partnershipId)}
                  variant="secondary"
                  aria-label={t("editLabel", { name: item.partner.name ?? tName("unknown") })}
                >
                  {t("edit")}
                </LinkButton>
                <RemovePartnershipButton
                  partnershipId={item.partnershipId}
                  partnerName={item.partner.name ?? tName("unknown")}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
