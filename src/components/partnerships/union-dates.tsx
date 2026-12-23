import { useTranslations } from "next-intl";
import type { PartnerItem } from "@/lib/partnerships/dto";
import { UnionDate } from "./union-date";

type UnionDatesProps = { item: PartnerItem };

/** "Fin" appears only for ended unions, so an unknown end differs from no known end. */
export function UnionDates({ item }: UnionDatesProps) {
  const t = useTranslations("partnerships");
  return (
    <dl className="flex flex-col gap-1 px-4 pb-3 text-sm">
      <UnionDate label={t("start")} date={item.start} note={item.startNote} />
      {item.hasEnded ? <UnionDate label={t("end")} date={item.end} note={item.endNote} /> : null}
    </dl>
  );
}
