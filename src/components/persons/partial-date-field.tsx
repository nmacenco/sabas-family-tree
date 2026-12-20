// src/components/persons/partial-date-field.tsx
// Precision first, then the date (exact) or the year (year/approx); nothing for unknown.
import { useTranslations } from "next-intl";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import type { PartialDateFormValue } from "@/lib/partial-date";
import { DATE_PRECISION, type DatePrecision } from "@/lib/persons/enums";

type PartialDateFieldProps = {
  id: string;
  label: string;
  value: PartialDateFormValue;
  error?: string;
  onChange: (value: PartialDateFormValue) => void;
};

function isDatePrecision(value: string): value is DatePrecision {
  return (DATE_PRECISION as readonly string[]).includes(value);
}

export function PartialDateField({ id, label, value, error, onChange }: PartialDateFieldProps) {
  const t = useTranslations("persons");
  const options = DATE_PRECISION.map((precision) => ({
    value: precision,
    label: t(`enums.datePrecision.${precision}`),
  }));
  const isExact = value.precision === "exact";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <SelectField
        id={`${id}-precision`}
        label={t("form.precisionLabel", { field: label })}
        options={options}
        value={value.precision}
        onChange={(event) => {
          const precision = event.target.value;
          // Switching precision resets the value: a full date is not a year and vice versa.
          if (isDatePrecision(precision)) onChange({ precision, value: "" });
        }}
      />
      {value.precision === "unknown" ? null : (
        <TextField
          id={id}
          label={isExact ? label : t("form.yearLabel", { field: label })}
          type={isExact ? "date" : "text"}
          inputMode={isExact ? undefined : "numeric"}
          maxLength={isExact ? undefined : 4}
          hint={isExact ? undefined : t("form.yearHint")}
          value={value.value}
          error={error}
          onChange={(event) => onChange({ precision: value.precision, value: event.target.value })}
        />
      )}
    </div>
  );
}
