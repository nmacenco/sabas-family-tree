// src/components/persons/partial-date-text.tsx
import { useFormatter, useTranslations } from "next-intl";
import { formatPartialYear, type PartialDate } from "@/lib/partial-date";

/** Exact dates in long local format; year-only dates as "1950" or "~1950". */
export function PartialDateText({ date, precision }: PartialDate) {
  const format = useFormatter();
  const t = useTranslations("persons.values");
  if (precision === "exact" && date) {
    // Stored as a plain calendar date: format in UTC so no time zone shifts the day.
    return (
      <>{format.dateTime(new Date(`${date}T00:00:00Z`), { dateStyle: "long", timeZone: "UTC" })}</>
    );
  }
  return <>{formatPartialYear({ date, precision }) ?? t("unknownDate")}</>;
}
