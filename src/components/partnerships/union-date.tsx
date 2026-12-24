import { PartialDateText } from "@/components/persons/partial-date-text";
import type { PartialDate } from "@/lib/partial-date";

type UnionDateProps = { label: string; date: PartialDate; note: string | null };

export function UnionDate({ label, date, note }: UnionDateProps) {
  return (
    <div className="flex flex-wrap gap-x-2">
      <dt className="text-muted-foreground">{label}:</dt>
      <dd className="text-foreground">
        <PartialDateText {...date} />
        {note ? <span className="block text-muted-foreground">{note}</span> : null}
      </dd>
    </div>
  );
}
