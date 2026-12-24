// src/lib/tree/url.ts
// Builds /tree links. Coordinates are rounded so the URL stays stable while panning.
import type { TreeViewport } from "./query";

export const TREE_PATH = "/tree";

export type TreeLocation = {
  focusId: string;
  expandedIds?: readonly string[];
  viewport?: TreeViewport | null;
};

export function buildTreeSearch({ focusId, expandedIds = [], viewport }: TreeLocation): string {
  const params = new URLSearchParams({ focus: focusId });
  if (expandedIds.length > 0) params.set("expanded", expandedIds.join(","));
  if (viewport) {
    params.set("x", String(Math.round(viewport.x)));
    params.set("y", String(Math.round(viewport.y)));
    params.set("zoom", String(Math.round(viewport.zoom * 100) / 100));
  }
  return params.toString();
}

export function treeHref(location: TreeLocation): string {
  return `${TREE_PATH}?${buildTreeSearch(location)}`;
}

/** Person picker of /tree (no focus): keeps the search; page 1 is omitted. */
export function treePickerHref(q: string | undefined, page: number): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `${TREE_PATH}?${search}` : TREE_PATH;
}
