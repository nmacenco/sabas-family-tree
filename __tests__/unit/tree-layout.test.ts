import { describe, expect, it } from "vitest";
import { visibleSubgraph, type TreeGraph } from "@/lib/tree/graph";
import { layoutTree, type TreeLayout } from "@/lib/tree/layout";
import { CARD_WIDTH, NODE_GAP, ROW_HEIGHT } from "@/lib/tree/layout-placements";
import { buildGraph, treePerson } from "../helpers/tree-fixtures";

function position(layout: TreeLayout, id: string) {
  const node = layout.nodes.find((candidate) => candidate.id === id);
  if (!node) throw new Error(`No node ${id}`);
  return node;
}

function expectNoOverlap(layout: TreeLayout) {
  const rows = new Map<number, number[]>();
  for (const node of layout.nodes.filter(({ kind }) => kind === "person")) {
    rows.set(node.y, [...(rows.get(node.y) ?? []), node.x]);
  }
  for (const xs of rows.values()) {
    const sorted = [...xs].sort((a, b) => a - b);
    sorted.slice(1).forEach((x, index) => {
      expect(x - (sorted[index] ?? 0)).toBeGreaterThanOrEqual(CARD_WIDTH + NODE_GAP);
    });
  }
}

function visibleLayout(graph: TreeGraph, focusId: string, expandedIds: string[] = []) {
  return layoutTree(visibleSubgraph({ graph, focusId, expandedIds }), focusId);
}

const grandparents = buildGraph({
  persons: ["ana", "dad", "mom", "gpa", "gma", "gpb", "gmb", "ggp"],
  links: [
    ["dad", "ana"],
    ["mom", "ana"],
    ["gpa", "dad"],
    ["gma", "dad"],
    ["gpb", "mom"],
    ["gmb", "mom"],
    ["ggp", "gpa"],
  ],
  unions: [
    ["dad", "mom"],
    ["gpa", "gma"],
    ["gpb", "gmb"],
  ],
});

describe("layoutTree", () => {
  it("places a lone focus at the origin", () => {
    const layout = layoutTree(buildGraph({ persons: ["ana"] }), "ana");
    expect(layout.nodes).toEqual([{ kind: "person", id: "ana", x: 0, y: 0 }]);
    expect(layout.edges).toEqual([]);
  });

  it("returns an empty layout for an unknown focus", () => {
    expect(layoutTree(buildGraph({ persons: ["ana"] }), "nobody")).toEqual({
      nodes: [],
      edges: [],
    });
  });

  it("centers two parents above the focus, joined by their union", () => {
    const layout = visibleLayout(grandparents, "ana");
    const [dad, mom, ana] = ["dad", "mom", "ana"].map((id) => position(layout, id));
    expect(dad?.y).toBe(-ROW_HEIGHT);
    expect(((dad?.x ?? 0) + (mom?.x ?? 0)) / 2).toBe(ana?.x);
    expect(position(layout, "union:dad+mom").x).toBe(ana?.x);
    expect(layout.edges).toContainEqual(
      expect.objectContaining({ source: "union:dad+mom", target: "ana", kind: "parent" }),
    );
  });

  it("places four grandparents two rows up without overlap, and no great-grandparent", () => {
    const layout = visibleLayout(grandparents, "ana");
    for (const id of ["gpa", "gma", "gpb", "gmb"]) {
      expect(position(layout, id).y).toBe(-2 * ROW_HEIGHT);
    }
    expect(layout.nodes.some(({ id }) => id === "ggp")).toBe(false);
    expectNoOverlap(layout);
  });

  it("links a child with a single registered parent directly to that parent", () => {
    const graph = buildGraph({ persons: ["ana", "mom"], links: [["mom", "ana"]] });
    const layout = layoutTree(graph, "ana");
    expect(position(layout, "mom").x).toBe(position(layout, "ana").x);
    expect(layout.edges).toEqual([expect.objectContaining({ source: "mom", target: "ana" })]);
  });

  it("orders partners by union start, unknown starts last", () => {
    const graph = buildGraph({
      persons: ["ana", "late", "early", "unknown"],
      unions: [
        ["ana", "late", "1990-01-01"],
        ["ana", "unknown", null],
        ["ana", "early", "1970-01-01"],
      ],
    });
    const layout = layoutTree(graph, "ana");
    const xs = ["ana", "early", "late", "unknown"].map((id) => position(layout, id).x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });

  it("draws a person reachable twice once, with an extra edge", () => {
    // Two cousins married: "kid" is a descendant of both "gp" children.
    const graph = buildGraph({
      persons: ["kid", "p1", "p2", "gp"],
      links: [
        ["p1", "kid"],
        ["p2", "kid"],
        ["gp", "p1"],
        ["gp", "p2"],
      ],
    });
    const layout = layoutTree(graph, "kid");
    expect(layout.nodes.filter(({ id }) => id === "gp")).toHaveLength(1);
    const fromGp = layout.edges.filter(({ source }) => source === "gp");
    expect(fromGp.map(({ target }) => target).sort()).toEqual(["p1", "p2"]);
  });

  it("is deterministic", () => {
    expect(visibleLayout(grandparents, "ana")).toEqual(visibleLayout(grandparents, "ana"));
  });

  it("groups children under the union they come from, half siblings apart", () => {
    const graph = buildGraph({
      persons: [
        "ana",
        "first",
        "second",
        treePerson("kid1", "2000-01-01"),
        treePerson("kid2", "2001-01-01"),
        treePerson("half", "2010-01-01"),
      ],
      links: [
        ["ana", "kid1"],
        ["first", "kid1"],
        ["ana", "kid2"],
        ["first", "kid2"],
        ["ana", "half"],
        ["second", "half"],
      ],
      unions: [
        ["ana", "first", "1995-01-01"],
        ["ana", "second", "2008-01-01"],
      ],
    });
    const layout = visibleLayout(graph, "ana", ["ana"]);
    const edgeTo = (id: string) => layout.edges.find(({ target }) => target === id)?.source;
    expect(edgeTo("kid1")).toBe("union:ana+first");
    expect(edgeTo("kid2")).toBe("union:ana+first");
    expect(edgeTo("half")).toBe("union:ana+second");
    expect(position(layout, "kid1").y).toBe(ROW_HEIGHT);
    expect(position(layout, "kid1").x).toBeLessThan(position(layout, "half").x);
    expectNoOverlap(layout);
  });

  it("keeps two expanded branches from overlapping", () => {
    const graph = buildGraph({
      persons: ["ana", "b1", "b2", "c1", "c2", "c3", "c4"],
      links: [
        ["ana", "b1"],
        ["ana", "b2"],
        ["b1", "c1"],
        ["b1", "c2"],
        ["b2", "c3"],
        ["b2", "c4"],
      ],
    });
    const layout = visibleLayout(graph, "ana", ["ana", "b1", "b2"]);
    expect(layout.nodes.filter(({ y }) => y === 2 * ROW_HEIGHT)).toHaveLength(4);
    expectNoOverlap(layout);
  });

  it("places siblings in the focus row and uncles in the parents' row", () => {
    const graph = buildGraph({
      persons: ["ana", "dad", "gpa", "sis", "uncle"],
      links: [
        ["dad", "ana"],
        ["dad", "sis"],
        ["gpa", "dad"],
        ["gpa", "uncle"],
      ],
    });
    const layout = visibleLayout(graph, "ana", ["dad", "gpa"]);
    expect(position(layout, "sis").y).toBe(0);
    expect(position(layout, "uncle").y).toBe(-ROW_HEIGHT);
    expectNoOverlap(layout);
  });

  it("places a leftover partner next to its partner's row", () => {
    const graph = buildGraph({
      persons: ["ana", "dad", "stepmom"],
      links: [["dad", "ana"]],
      unions: [["dad", "stepmom"]],
    });
    const layout = visibleLayout(graph, "ana", ["dad"]);
    expect(position(layout, "stepmom").y).toBe(-ROW_HEIGHT);
    expect(layout.nodes.some(({ id }) => id === "union:dad+stepmom")).toBe(true);
    expectNoOverlap(layout);
  });
});
