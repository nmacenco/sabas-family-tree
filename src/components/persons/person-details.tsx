// src/components/persons/person-details.tsx
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { PersonDto } from "@/lib/persons/dto";
import { toLivingAnswer } from "@/lib/persons/form-values";
import { PartialDateText } from "./partial-date-text";

type PersonDetailsProps = { person: PersonDto };

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:gap-4">
      <dt className="text-sm font-medium text-muted-foreground sm:w-48">{label}</dt>
      <dd className="whitespace-pre-line text-foreground">{children}</dd>
    </div>
  );
}

function DateNote({ note }: { note: string | null }) {
  if (!note) return null;
  return <span className="block text-sm text-muted-foreground">{note}</span>;
}

export function PersonDetails({ person }: PersonDetailsProps) {
  const t = useTranslations("persons");
  const empty = t("values.empty");
  return (
    <dl className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface px-4">
      <Row label={t("fields.givenName")}>{person.givenName ?? empty}</Row>
      <Row label={t("fields.familyName")}>{person.familyName ?? empty}</Row>
      <Row label={t("fields.nameStatus")}>{t(`enums.nameStatus.${person.nameStatus}`)}</Row>
      <Row label={t("fields.sex")}>{person.sex ? t(`enums.sex.${person.sex}`) : empty}</Row>
      <Row label={t("fields.isLiving")}>
        {t(`enums.isLiving.${toLivingAnswer(person.isLiving)}`)}
      </Row>
      <Row label={t("fields.inTree")}>{t(`enums.inTree.${String(person.inTree)}`)}</Row>
      <Row label={t("fields.birthDate")}>
        <PartialDateText date={person.birthDate} precision={person.birthDatePrecision} />
        <DateNote note={person.birthDateNote} />
      </Row>
      <Row label={t("fields.birthPlace")}>{person.birthPlace ?? empty}</Row>
      <Row label={t("fields.deathDate")}>
        <PartialDateText date={person.deathDate} precision={person.deathDatePrecision} />
        <DateNote note={person.deathDateNote} />
      </Row>
      <Row label={t("fields.deathPlace")}>{person.deathPlace ?? empty}</Row>
      <Row label={t("fields.reviewStatus")}>{t(`enums.reviewStatus.${person.reviewStatus}`)}</Row>
      <Row label={t("fields.notes")}>{person.notes ?? empty}</Row>
    </dl>
  );
}
