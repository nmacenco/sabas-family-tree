// src/components/partnerships/partnership-fields.tsx
// Union fields: start, "has it ended?" and, only when it has, the end. Rendered inside a client
// form; no state of its own.
import { useTranslations } from "next-intl";
import { PartialDateField } from "@/components/persons/partial-date-field";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import type { PartnershipFormValues } from "@/lib/partnerships/form-values";
import { DATE_NOTE_MAX_LENGTH } from "@/lib/persons/validators";

type PartnershipFieldsProps = {
  values: PartnershipFormValues;
  errorText: (field: string) => string | undefined;
  onChange: (patch: Partial<PartnershipFormValues>) => void;
};

export function PartnershipFields({ values, errorText, onChange }: PartnershipFieldsProps) {
  const t = useTranslations("partnerships");
  const endedOptions = (["no", "yes"] as const).map((value) => ({
    value,
    label: t(`hasEnded.${value}`),
  }));
  return (
    <fieldset className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
      <legend className="px-1 text-base font-semibold text-foreground">
        {t("form.sectionUnion")}
      </legend>
      <PartialDateField
        id="startDate"
        label={t("form.startDate")}
        value={values.start}
        error={errorText("startDate") ?? errorText("startDatePrecision")}
        onChange={(start) => onChange({ start })}
      />
      <TextField
        id="startDateNote"
        label={t("form.startNote")}
        value={values.startNote}
        maxLength={DATE_NOTE_MAX_LENGTH}
        error={errorText("startDateNote")}
        onChange={(event) => onChange({ startNote: event.target.value })}
      />
      <SelectField
        id="hasEnded"
        label={t("hasEnded.label")}
        hint={t("form.endHint")}
        options={endedOptions}
        value={values.hasEnded ? "yes" : "no"}
        error={errorText("hasEnded")}
        onChange={(event) => onChange({ hasEnded: event.target.value === "yes" })}
      />
      {values.hasEnded ? (
        <>
          <PartialDateField
            id="endDate"
            label={t("form.endDate")}
            value={values.end}
            error={errorText("endDate") ?? errorText("endDatePrecision")}
            onChange={(end) => onChange({ end })}
          />
          <TextField
            id="endDateNote"
            label={t("form.endNote")}
            value={values.endNote}
            maxLength={DATE_NOTE_MAX_LENGTH}
            error={errorText("endDateNote")}
            onChange={(event) => onChange({ endNote: event.target.value })}
          />
        </>
      ) : null}
    </fieldset>
  );
}
