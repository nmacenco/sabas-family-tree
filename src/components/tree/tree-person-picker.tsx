// src/components/tree/tree-person-picker.tsx
// /tree without a focus: search a person and open the tree centered on them.
import { useTranslations } from "next-intl";
import { PersonList } from "@/components/persons/person-list";
import { PersonSearch } from "@/components/persons/person-search";
import { Alert } from "@/components/ui/alert";
import { Pagination } from "@/components/ui/pagination";
import type { PersonListItem } from "@/lib/persons/dto";
import { TREE_PATH, treeHref } from "@/lib/tree/url";

type TreePersonPickerProps = {
  items: readonly PersonListItem[];
  q: string | undefined;
  page: number;
  totalPages: number;
  previousHref: string | null;
  nextHref: string | null;
  /** A focus was asked for but does not exist or was deleted. */
  isFocusMissing: boolean;
};

const focusHref = (personId: string) => treeHref({ focusId: personId });

export function TreePersonPicker(props: TreePersonPickerProps) {
  const { items, q, page, totalPages, previousHref, nextHref, isFocusMissing } = props;
  const t = useTranslations("tree.picker");
  const tPagination = useTranslations("common.pagination");
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("title")}</h1>
        <p className="text-muted-foreground">{t("description")}</p>
      </header>
      {isFocusMissing ? <Alert tone="warning">{t("focusMissing")}</Alert> : null}
      <PersonSearch action={TREE_PATH} defaultQuery={q ?? ""} />
      {items.length === 0 ? (
        <Alert>{q ? t("noMatches", { q }) : t("empty")}</Alert>
      ) : (
        <PersonList items={items} hrefFor={focusHref} />
      )}
      {totalPages > 1 ? (
        <Pagination
          label={tPagination("label")}
          status={tPagination("status", { page, totalPages })}
          previousLabel={tPagination("previous")}
          nextLabel={tPagination("next")}
          previousHref={previousHref}
          nextHref={nextHref}
        />
      ) : null}
    </main>
  );
}
