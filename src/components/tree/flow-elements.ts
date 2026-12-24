// src/components/tree/flow-elements.ts
// Adapts the pure layout (src/lib/tree/layout.ts) to React Flow nodes and edges.
import type { Edge, Node } from "@xyflow/react";
import type { TreePersonItem } from "@/lib/tree/dto";
import type { TreeLayout } from "@/lib/tree/layout";

export type PersonNodeData = {
  person: TreePersonItem;
  isFocus: boolean;
  isExpanded: boolean;
  isLoading: boolean;
  onToggle: (personId: string) => void;
};

export type PersonFlowNode = Node<PersonNodeData, "person">;
export type UnionFlowNode = Node<Record<string, never>, "union">;
export type TreeFlowNode = PersonFlowNode | UnionFlowNode;

type NodeState = {
  persons: Record<string, TreePersonItem>;
  focusId: string;
  expandedIds: readonly string[];
  loadingId: string | null;
  onToggle: (personId: string) => void;
};

/** The layout is the only source of positions: nodes are neither dragged nor selected. */
const STATIC = { draggable: false, selectable: false, focusable: false, connectable: false };

export function toFlowNodes(layout: TreeLayout, state: NodeState): TreeFlowNode[] {
  return layout.nodes.flatMap((node): TreeFlowNode[] => {
    const position = { x: node.x, y: node.y };
    if (node.kind === "union")
      return [{ ...STATIC, id: node.id, type: "union", position, data: {} }];
    const person = state.persons[node.id];
    if (!person) return [];
    return [
      {
        ...STATIC,
        id: node.id,
        type: "person",
        position,
        data: {
          person,
          isFocus: node.id === state.focusId,
          isExpanded: state.expandedIds.includes(node.id),
          isLoading: state.loadingId === node.id,
          onToggle: state.onToggle,
        },
      },
    ];
  });
}

export function toFlowEdges(layout: TreeLayout): Edge[] {
  return layout.edges.map(({ id, kind, source, target, sourceHandle, targetHandle }) => ({
    id,
    source,
    target,
    sourceHandle,
    targetHandle,
    type: kind === "partner" ? "straight" : "smoothstep",
    selectable: false,
    focusable: false,
  }));
}
