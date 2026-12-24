"use client";
// src/hooks/use-tree-expansion.ts
// Canvas state: the loaded graph, who is expanded and who is loading. Expanding loads one
// generation once; collapsing only hides it.
import { useRef, useState } from "react";
import { fetchDescendants } from "@/lib/tree/api-client";
import { isExpanded, toggleExpanded } from "@/lib/tree/expansion";
import { mergeGraphs, type TreeGraph } from "@/lib/tree/graph";

export type TreeExpansionState = { graph: TreeGraph; expandedIds: string[] };

type TreeExpansionInit = TreeExpansionState & { loadedIds: readonly string[] };

export function useTreeExpansion(init: TreeExpansionInit) {
  const [state, setState] = useState<TreeExpansionState>({
    graph: init.graph,
    expandedIds: init.expandedIds,
  });
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const loaded = useRef(new Set(init.loadedIds));

  /** Returns the next state, or null when nothing changed (busy or failed). */
  async function toggle(personId: string): Promise<TreeExpansionState | null> {
    if (loadingId) return null;
    setHasError(false);
    if (isExpanded(state.expandedIds, personId) || loaded.current.has(personId)) {
      const next = { ...state, expandedIds: toggleExpanded(state.expandedIds, personId) };
      setState(next);
      return next;
    }
    setLoadingId(personId);
    const result = await fetchDescendants(personId);
    setLoadingId(null);
    if (result.status === "failed") {
      setHasError(true);
      return null;
    }
    loaded.current.add(personId);
    const next = {
      graph: mergeGraphs(state.graph, result.graph),
      expandedIds: toggleExpanded(state.expandedIds, personId),
    };
    setState(next);
    return next;
  }

  return { ...state, loadingId, hasError, toggle };
}
