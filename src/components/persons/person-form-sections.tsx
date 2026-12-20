// src/components/persons/person-form-sections.tsx
// Field groups of PersonForm. Rendered inside the client form; no state of their own.
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { TextareaField } from "@/components/ui/textarea-field";
import { NAME_STATUS, REVIEW_STATUS, SEX, type Sex } from "@/lib/persons/enums";
import {
  LIVING_ANSWERS,
  type LifeEventFormValues,
  type PersonFormValues,
} from "@/lib/persons/form-values";
import {
  DATE_NOTE_MAX_LENGTH,
  NAME_MAX_LENGTH,
  NOTES_MAX_LENGTH,
  PLACE_MAX_LENGTH,
} from "@/lib/persons/validators";
import { PartialDateField } from "./partial-date-field";

export type SectionProps = {
  values: PersonFormValues;
  errorText: (field: string) => string | undefined;
  onChange: (patch: Partial<PersonFormValues>) => void;
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
      <legend className="px-1 text-base font-semibold text-foreground">{title}</legend>
      {children}
    </fieldset>
  );
}

/** The option matching a <select> value, or `fallback` if the value is not allowed. */
function pick<T extends string>(allowed: readonly T[], value: string, fallback: T): T {
  return allowed.find((candidate) => candidate === value) ?? fallback;
}

export function NameSection({ values, errorText, onChange }: SectionProps) {
  const t = useTranslations("persons");
  const statusOptions = NAME_STATUS.map((v) => ({ value: v, label: t(`enums.nameStatus.${v}`) }));
  return (
    <Section title={t("form.sectionName")}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="givenName"
          label={t("fields.givenName")}
          value={values.givenName}
          maxLength={NAME_MAX_LENGTH}
          autoComplete="off"
          error={errorText("givenName")}
          onChange={(event) => onChange({ givenName: event.target.value })}
        />
        <TextField
          id="familyName"
          label={t("fields.familyName")}
          value={values.familyName}
          maxLength={NAME_MAX_LENGTH}
          autoComplete="off"
          error={errorText("familyName")}
          onChange={(event) => onChange({ familyName: event.target.value })}
        />
      </div>
      <SelectField
        id="nameStatus"
        label={t("fields.nameStatus")}
        options={statusOptions}
        value={values.nameStatus}
        error={errorText("nameStatus")}
        onChange={(event) =>
          onChange({ nameStatus: pick(NAME_STATUS, event.target.value, values.nameStatus) })
        }
      />
    </Section>
  );
}

export function StatusSection({ values, errorText, onChange }: SectionProps) {
  const t = useTranslations("persons");
  const sexOptions = [
    { value: "", label: t("enums.sex.unset") },
    ...SEX.map((v) => ({ value: v, label: t(`enums.sex.${v}`) })),
  ];
  const livingOptions = LIVING_ANSWERS.map((v) => ({
    value: v,
    label: t(`enums.isLiving.${v}`),
  }));
  const inTreeOptions = (["true", "false"] as const).map((v) => ({
    value: v,
    label: t(`enums.inTree.${v}`),
  }));
  return (
    <Section title={t("form.sectionStatus")}>
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField
          id="sex"
          label={t("fields.sex")}
          options={sexOptions}
          value={values.sex}
          error={errorText("sex")}
          onChange={(event) =>
            onChange({ sex: pick<Sex | "">(["", ...SEX], event.target.value, values.sex) })
          }
        />
        <SelectField
          id="isLiving"
          label={t("fields.isLiving")}
          options={livingOptions}
          value={values.isLiving}
          error={errorText("isLiving")}
          onChange={(event) =>
            onChange({ isLiving: pick(LIVING_ANSWERS, event.target.value, values.isLiving) })
          }
        />
        <SelectField
          id="inTree"
          label={t("fields.inTree")}
          options={inTreeOptions}
          value={String(values.inTree)}
          error={errorText("inTree")}
          onChange={(event) => onChange({ inTree: event.target.value === "true" })}
        />
      </div>
    </Section>
  );
}

type LifeEventSectionProps = SectionProps & { event: "birth" | "death" };

export function LifeEventSection({ values, errorText, onChange, event }: LifeEventSectionProps) {
  const t = useTranslations("persons");
  const current = values[event];
  const update = (patch: Partial<LifeEventFormValues>) =>
    onChange({ [event]: { ...current, ...patch } });
  return (
    <Section title={t(event === "birth" ? "form.sectionBirth" : "form.sectionDeath")}>
      <PartialDateField
        id={`${event}Date`}
        label={t(`fields.${event}Date`)}
        value={current.date}
        error={errorText(`${event}Date`) ?? errorText(`${event}DatePrecision`)}
        onChange={(date) => update({ date })}
      />
      <TextField
        id={`${event}DateNote`}
        label={t(`fields.${event}DateNote`)}
        value={current.note}
        maxLength={DATE_NOTE_MAX_LENGTH}
        error={errorText(`${event}DateNote`)}
        onChange={(e) => update({ note: e.target.value })}
      />
      <TextField
        id={`${event}Place`}
        label={t(`fields.${event}Place`)}
        value={current.place}
        maxLength={PLACE_MAX_LENGTH}
        error={errorText(`${event}Place`)}
        onChange={(e) => update({ place: e.target.value })}
      />
    </Section>
  );
}

export function NotesSection({ values, errorText, onChange }: SectionProps) {
  const t = useTranslations("persons");
  const reviewOptions = REVIEW_STATUS.map((v) => ({
    value: v,
    label: t(`enums.reviewStatus.${v}`),
  }));
  return (
    <Section title={t("form.sectionNotes")}>
      <SelectField
        id="reviewStatus"
        label={t("fields.reviewStatus")}
        options={reviewOptions}
        value={values.reviewStatus}
        error={errorText("reviewStatus")}
        onChange={(event) =>
          onChange({ reviewStatus: pick(REVIEW_STATUS, event.target.value, values.reviewStatus) })
        }
      />
      <TextareaField
        id="notes"
        label={t("fields.notes")}
        value={values.notes}
        maxLength={NOTES_MAX_LENGTH}
        error={errorText("notes")}
        onChange={(event) => onChange({ notes: event.target.value })}
      />
    </Section>
  );
}
