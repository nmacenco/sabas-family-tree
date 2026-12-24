// src/app/tree/page.tsx
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PersonName } from "@/components/persons/person-name";
import { SessionRequired } from "@/components/persons/session-required";
import { TreeCanvas } from "@/components/tree/tree-canvas";
import { TreePersonPicker } from "@/components/tree/tree-person-picker";
import { LinkButton } from "@/components/ui/link-button";
import { getSession } from "@/lib/auth";
import { findCandidates } from "@/lib/persons/candidates";
import { toPersonListItem } from "@/lib/persons/dto";
import { toUrlSearchParams } from "@/lib/persons/list-query";
import { parseTreeQuery } from "@/lib/tree/query";
import { getTreeState, type TreeState } from "@/lib/tree/queries";
import { treePickerHref } from "@/lib/tree/url";

type TreePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function Picker({
  search,
  isFocusMissing,
}: {
  search: URLSearchParams;
  isFocusMissing: boolean;
}) {
  const result = await findCandidates({ search, excludeIds: [], href: treePickerHref });
  if (result.status === "outOfRange") redirect(result.lastPageHref);
  const { items, ...page } = result;
  return (
    <TreePersonPicker
      items={items.map(toPersonListItem)}
      q={page.q}
      page={page.page}
      totalPages={page.totalPages}
      previousHref={page.previousHref}
      nextHref={page.nextHref}
      isFocusMissing={isFocusMissing}
    />
  );
}

type TreeViewProps = {
  state: TreeState;
  focusId: string;
  query: ReturnType<typeof parseTreeQuery>;
};

async function TreeView({ state, focusId, query }: TreeViewProps) {
  const t = await getTranslations("tree");
  const focus = state.graph.persons[focusId];
  const loaded = new Set(state.loadedIds);
  return (
    <main className="flex h-dvh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h1 className="text-lg font-semibold text-foreground">
          {t("title")}
          {focus ? (
            <span className="ml-2 font-normal text-muted-foreground">
              <PersonName name={focus.name} isDoubtful={focus.isDoubtful} />
            </span>
          ) : null}
        </h1>
        <div className="flex flex-wrap gap-2">
          <LinkButton href={`/persons/${focusId}`} variant="secondary">
            {t("backToProfile")}
          </LinkButton>
          <LinkButton href="/tree" variant="secondary">
            {t("changePerson")}
          </LinkButton>
        </div>
      </header>
      <div className="min-h-0 flex-1">
        <TreeCanvas
          key={focusId}
          graph={state.graph}
          focusId={focusId}
          expandedIds={query.expandedIds.filter((id) => loaded.has(id))}
          loadedIds={state.loadedIds}
          initialViewport={query.viewport}
        />
      </div>
    </main>
  );
}

export default async function TreePage({ searchParams }: TreePageProps) {
  if (!(await getSession())) return <SessionRequired />;

  const search = toUrlSearchParams(await searchParams);
  const query = parseTreeQuery(search);
  const state = query.focusId ? await getTreeState(query.focusId, query.expandedIds) : null;
  if (!state || !query.focusId) {
    return <Picker search={search} isFocusMissing={search.has("focus")} />;
  }
  return <TreeView state={state} focusId={query.focusId} query={query} />;
}
