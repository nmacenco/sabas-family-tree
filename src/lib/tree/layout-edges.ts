// src/lib/tree/layout-edges.ts
// Lines of the canvas: each member of a union to its union node, and each child to the union
// of its parents or, without one, to each parent on its own.
import { compareIds, parentIdsOf, type TreeGraph } from "./graph";
import { unionNodeId, type Placement } from "./layout-placements";

export type HandleId = "top" | "bottom" | "left" | "right";

export type LayoutEdge = {
  id: string;
  kind: "partner" | "parent";
  source: string;
  target: string;
  sourceHandle: HandleId;
  targetHandle: HandleId;
};

type Positions = ReadonlyMap<string, Placement>;

function partnerEdges(graph: TreeGraph, positions: Positions): LayoutEdge[] {
  return graph.unions.flatMap((union) => {
    const node = positions.get(unionNodeId(union.id));
    if (!node) return [];
    return [union.personAId, union.personBId].flatMap((memberId): LayoutEdge[] => {
      const member = positions.get(memberId);
      if (!member) return [];
      const isLeft = member.x < node.x;
      return [
        {
          id: `partner:${union.id}:${memberId}`,
          kind: "partner",
          source: memberId,
          target: node.id,
          sourceHandle: isLeft ? "right" : "left",
          targetHandle: isLeft ? "left" : "right",
        },
      ];
    });
  });
}

function parentEdge(source: string, childId: string): LayoutEdge {
  return {
    id: `parent:${source}:${childId}`,
    kind: "parent",
    source,
    target: childId,
    sourceHandle: "bottom",
    targetHandle: "top",
  };
}

function childEdges(graph: TreeGraph, positions: Positions, childId: string): LayoutEdge[] {
  const parents = parentIdsOf(graph, childId).filter((id) => positions.has(id));
  const union = [...graph.unions]
    .sort((left, right) => compareIds(left.id, right.id))
    .find(
      (candidate) =>
        parents.includes(candidate.personAId) &&
        parents.includes(candidate.personBId) &&
        positions.has(unionNodeId(candidate.id)),
    );
  const covered = union ? [union.personAId, union.personBId] : [];
  const edges = union ? [parentEdge(unionNodeId(union.id), childId)] : [];
  return [
    ...edges,
    ...parents.filter((id) => !covered.includes(id)).map((id) => parentEdge(id, childId)),
  ];
}

export function buildEdges(graph: TreeGraph, positions: Positions): LayoutEdge[] {
  const children = [...new Set(graph.parentLinks.map((link) => link.childId))]
    .filter((id) => positions.has(id))
    .sort(compareIds);
  return [
    ...partnerEdges(graph, positions),
    ...children.flatMap((id) => childEdges(graph, positions, id)),
  ];
}
