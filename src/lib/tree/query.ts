// src/lib/tree/query.ts
// Query-string contract of /tree (`?focus=&expanded=&x=&y=&zoom=`). It comes from shared links
// and hand edits: an invalid parameter is ignored, never an error page.
import { z } from "zod/v4";

export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 2;
/** Keeps a shared URL short; deeper views are reached by expanding again. */
export const MAX_EXPANDED = 50;

export type TreeViewport = { x: number; y: number; zoom: number };

export type TreeQuery = {
  focusId: string | null;
  expandedIds: string[];
  viewport: TreeViewport | null;
};

const personIdSchema = z.uuid();
const coordinateSchema = z.coerce.number().refine(Number.isFinite);

function parseId(value: string | null): string | null {
  const parsed = personIdSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function parseExpanded(value: string | null): string[] {
  if (!value) return [];
  const ids = value.split(",").flatMap((part) => parseId(part.trim()) ?? []);
  return [...new Set(ids)].slice(0, MAX_EXPANDED);
}

function parseNumber(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const parsed = coordinateSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** All three or none: a partial viewport falls back to centering on the focus. */
function parseViewport(params: URLSearchParams): TreeViewport | null {
  const x = parseNumber(params.get("x"));
  const y = parseNumber(params.get("y"));
  const zoom = parseNumber(params.get("zoom"));
  if (x === null || y === null || zoom === null) return null;
  return { x, y, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)) };
}

export function parseTreeQuery(params: URLSearchParams): TreeQuery {
  return {
    focusId: parseId(params.get("focus")),
    expandedIds: parseExpanded(params.get("expanded")),
    viewport: parseViewport(params),
  };
}
