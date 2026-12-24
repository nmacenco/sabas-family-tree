// src/components/tree/person-node-details.tsx
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { PartialDateText } from "@/components/persons/partial-date-text";
import type { TreePersonItem } from "@/lib/tree/dto";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm text-foreground">{children}</dd>
    </div>
  );
}

function Note({ note }: { note: string | null }) {
  if (!note) return null;
  return <span className="block text-xs text-muted-foreground">{note}</span>;
}

/** Details of a card. Never shows the person's free-text notes. */
export function PersonNodeDetails({ person }: { person: TreePersonItem }) {
  const t = useTranslations("tree.details");
  const empty = t("empty");
  const { details } = person;
  return (
    <dl className="flex w-64 flex-col gap-2 rounded-lg border border-border bg-surface p-3 shadow-md">
      <Row label={t("birth")}>
        <PartialDateText {...details.birth} />
        <Note note={details.birthNote} />
      </Row>
      <Row label={t("birthPlace")}>{details.birthPlace ?? empty}</Row>
      <Row label={t("death")}>
        <PartialDateText {...details.death} />
        <Note note={details.deathNote} />
      </Row>
      <Row label={t("deathPlace")}>{details.deathPlace ?? empty}</Row>
      {person.inTree ? null : <p className="text-xs text-muted-foreground">{t("external")}</p>}
    </dl>
  );
}
