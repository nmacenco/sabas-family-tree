// src/components/persons/person-search.tsx
// Plain GET form: works without JavaScript, so it stays a Server Component.
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { controlClasses } from "@/components/ui/form-field";
import { SEARCH_MAX_LENGTH } from "@/lib/persons/list-query";

type PersonSearchProps = { defaultQuery: string; includeExternal: boolean };

export function PersonSearch({ defaultQuery, includeExternal }: PersonSearchProps) {
  const t = useTranslations("persons.list");
  return (
    <form method="get" action="/persons" role="search" className="flex flex-col gap-2">
      <label htmlFor="person-search" className="text-sm font-medium text-foreground">
        {t("searchLabel")}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="person-search"
          name="q"
          type="search"
          defaultValue={defaultQuery}
          maxLength={SEARCH_MAX_LENGTH}
          className={controlClasses}
        />
        {includeExternal ? <input type="hidden" name="inTree" value="false" /> : null}
        <Button type="submit" variant="secondary">
          {t("searchSubmit")}
        </Button>
      </div>
    </form>
  );
}
