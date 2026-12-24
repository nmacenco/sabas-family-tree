"use client";
// src/components/tree/tree-canvas.tsx
// The pannable, zoomable canvas (docs/decisions/2026-12-24-tree-visualization.md). Positions
// come from the pure layout; this component only adapts them and handles the interaction.
import "@xyflow/react/dist/style.css";
import "@/styles/tree-canvas.css";
import {
  Background,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type AriaLabelConfig,
} from "@xyflow/react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Alert } from "@/components/ui/alert";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useTreeExpansion, type TreeExpansionState } from "@/hooks/use-tree-expansion";
import { useTreeUrlSync } from "@/hooks/use-tree-url-sync";
import { visibleSubgraph, type TreeGraph } from "@/lib/tree/graph";
import { layoutTree } from "@/lib/tree/layout";
import { MAX_ZOOM, MIN_ZOOM, type TreeViewport } from "@/lib/tree/query";
import { toFlowEdges, toFlowNodes } from "./flow-elements";
import { PersonNode } from "./person-node";
import { UnionNode } from "./union-node";

export type TreeCanvasProps = {
  graph: TreeGraph;
  focusId: string;
  expandedIds: string[];
  loadedIds: string[];
  initialViewport: TreeViewport | null;
};

const nodeTypes = { person: PersonNode, union: UnionNode };
const CENTER_DURATION_MS = 400;

function layoutOf({ graph, expandedIds }: TreeExpansionState, focusId: string) {
  return layoutTree(visibleSubgraph({ graph, focusId, expandedIds }), focusId);
}

function useAriaLabels(): Partial<AriaLabelConfig> {
  const t = useTranslations("tree.a11y");
  return {
    "controls.ariaLabel": t("controls"),
    "controls.zoomIn.ariaLabel": t("zoomIn"),
    "controls.zoomOut.ariaLabel": t("zoomOut"),
    "controls.fitView.ariaLabel": t("fitView"),
    "controls.interactive.ariaLabel": t("interactive"),
    "minimap.ariaLabel": t("minimap"),
    "node.a11yDescription.default": t("node"),
    "node.a11yDescription.keyboardDisabled": t("node"),
    "edge.a11yDescription.default": t("edge"),
  };
}

function TreeFlow({ graph, focusId, expandedIds, loadedIds, initialViewport }: TreeCanvasProps) {
  const t = useTranslations("tree");
  const ariaLabelConfig = useAriaLabels();
  const expansion = useTreeExpansion({ graph, expandedIds, loadedIds });
  const { onViewportChange } = useTreeUrlSync({
    focusId,
    expandedIds: expansion.expandedIds,
    initialViewport,
  });
  const prefersReducedMotion = usePrefersReducedMotion();
  const { setCenter, getZoom } = useReactFlow();

  async function toggle(personId: string) {
    const next = await expansion.toggle(personId);
    if (!next) return;
    const node = layoutOf(next, focusId).nodes.find(({ id }) => id === personId);
    if (!node) return;
    const duration = prefersReducedMotion ? 0 : CENTER_DURATION_MS;
    await setCenter(node.x, node.y, { zoom: getZoom(), duration });
  }

  const layout = useMemo(
    () => layoutOf({ graph: expansion.graph, expandedIds: expansion.expandedIds }, focusId),
    [expansion.graph, expansion.expandedIds, focusId],
  );
  const nodes = toFlowNodes(layout, {
    persons: expansion.graph.persons,
    focusId,
    expandedIds: expansion.expandedIds,
    loadingId: expansion.loadingId,
    onToggle: (personId) => void toggle(personId),
  });

  return (
    <ReactFlow
      className="tree-canvas"
      nodes={nodes}
      edges={toFlowEdges(layout)}
      nodeTypes={nodeTypes}
      nodeOrigin={[0.5, 0.5]}
      minZoom={MIN_ZOOM}
      maxZoom={MAX_ZOOM}
      defaultViewport={initialViewport ?? undefined}
      fitView={!initialViewport}
      fitViewOptions={{ nodes: [{ id: focusId }], maxZoom: 1 }}
      onMoveEnd={(_event, viewport) => onViewportChange(viewport)}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      zoomOnDoubleClick={false}
      ariaLabelConfig={ariaLabelConfig}
    >
      <Background />
      <Controls showInteractive={false} />
      <MiniMap pannable zoomable />
      {expansion.hasError ? (
        <Panel position="top-center">
          <Alert tone="danger">{t("errors.loadFailed")}</Alert>
        </Panel>
      ) : null}
    </ReactFlow>
  );
}

export function TreeCanvas(props: TreeCanvasProps) {
  return (
    <ReactFlowProvider>
      <TreeFlow {...props} />
    </ReactFlowProvider>
  );
}
