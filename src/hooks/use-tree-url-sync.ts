"use client";
// src/hooks/use-tree-url-sync.ts
// Mirrors the view in the URL so a copied link reproduces it. replaceState: moving around
// never adds history entries.
import { useEffect, useRef } from "react";
import type { TreeViewport } from "@/lib/tree/query";
import { treeHref } from "@/lib/tree/url";

const DEBOUNCE_MS = 300;

type TreeUrlSyncInput = {
  focusId: string;
  expandedIds: readonly string[];
  initialViewport: TreeViewport | null;
};

function writeUrl(focusId: string, expandedIds: readonly string[], viewport: TreeViewport | null) {
  window.history.replaceState(
    window.history.state,
    "",
    treeHref({ focusId, expandedIds, viewport }),
  );
}

export function useTreeUrlSync({ focusId, expandedIds, initialViewport }: TreeUrlSyncInput) {
  const viewport = useRef(initialViewport);
  const expanded = useRef(expandedIds);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    expanded.current = expandedIds;
    writeUrl(focusId, expandedIds, viewport.current);
  }, [focusId, expandedIds]);

  useEffect(() => () => clearTimeout(timer.current), []);

  /** For React Flow's onMoveEnd. */
  function onViewportChange(next: TreeViewport) {
    viewport.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => writeUrl(focusId, expanded.current, viewport.current),
      DEBOUNCE_MS,
    );
  }

  return { onViewportChange };
}
