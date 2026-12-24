import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDescendantsStep, getTreeState, getTreeView } from "@/lib/tree/queries";
import { dbMock } from "../helpers/db-mock";
import { buildPersonRow } from "../helpers/person-fixtures";
import { renderSql } from "../helpers/sql";

vi.mock("@/db/client", async () => ({ db: (await import("../helpers/db-mock")).dbMock.db }));

function row(id: string, childCount = 0) {
  const { givenName, familyName, nameStatus, birthDate, birthDatePrecision, inTree } =
    buildPersonRow({ id });
  return {
    id,
    givenName,
    familyName,
    nameStatus,
    birthDate,
    birthDatePrecision,
    deathDate: null,
    deathDatePrecision: "unknown",
    inTree,
    birthDateNote: null,
    birthPlace: null,
    deathDateNote: null,
    deathPlace: null,
    childCount,
  };
}

const link = (parentId: string, childId: string) => ({ parentId, childId, kind: "biological" });
const union = (id: string, personAId: string, personBId: string) => ({
  id,
  personAId,
  personBId,
  startDate: null,
  hasEnded: false,
});

const selects = () => dbMock.methods().filter((method) => method === "select").length;

beforeEach(() => dbMock.reset());

describe("getTreeView", () => {
  it("returns null for a missing focus without further queries", async () => {
    dbMock.queue([]);
    expect(await getTreeView("ana")).toBeNull();
    expect(selects()).toBe(1);
  });

  it("does not ask for grandparents when the focus has no parents", async () => {
    dbMock.queue([row("ana")], [], []);
    const graph = await getTreeView("ana");
    expect(Object.keys(graph?.persons ?? {})).toEqual(["ana"]);
    // focus, parents, unions; no grandparents nor other persons.
    expect(selects()).toBe(3);
  });

  it("loads two generations of ancestors at most, and the unions among them", async () => {
    dbMock.queue(
      [row("ana")],
      [link("dad", "ana")],
      [link("gpa", "dad")],
      [union("u1", "ana", "partner"), union("u2", "dad", "stranger")],
      [row("dad"), row("gpa"), row("partner")],
    );
    const graph = await getTreeView("ana");
    expect(Object.keys(graph?.persons ?? {}).sort()).toEqual(["ana", "dad", "gpa", "partner"]);
    expect(graph?.parentLinks).toHaveLength(2);
    // The union of an ancestor with someone outside the view is dropped.
    expect(graph?.unions.map(({ id }) => id)).toEqual(["u1"]);
    expect(selects()).toBe(5);
  });

  it("filters out soft-deleted rows", async () => {
    dbMock.queue([]);
    await getTreeView("ana");
    const where = renderSql(dbMock.calls.find((call) => call.method === "where")?.args[0]);
    expect(where).toContain('"persons"."deleted_at" is null');
  });
});

describe("getDescendantsStep", () => {
  it("loads the children, their other parents and the partners", async () => {
    dbMock.queue(
      [link("ana", "kid")],
      [link("ana", "kid"), link("partner", "kid")],
      [union("u1", "ana", "partner")],
      [row("ana", 1), row("kid"), row("partner", 1)],
    );
    const graph = await getDescendantsStep(["ana"]);
    expect(Object.keys(graph.persons).sort()).toEqual(["ana", "kid", "partner"]);
    expect(graph.persons.ana?.childCount).toBe(1);
    expect(graph.parentLinks).toHaveLength(2);
    expect(selects()).toBe(4);
  });

  it("skips the co-parent query when there are no children", async () => {
    dbMock.queue([], [], [row("ana")]);
    const graph = await getDescendantsStep(["ana"]);
    expect(Object.keys(graph.persons)).toEqual(["ana"]);
    expect(selects()).toBe(3);
  });
});

describe("getTreeState", () => {
  it("returns null for a missing focus", async () => {
    dbMock.queue([]);
    expect(await getTreeState("ana", ["ana"])).toBeNull();
  });

  it("loads the expanded persons that are visible, generation by generation", async () => {
    dbMock.queue(
      // View of ana: no parents, no unions.
      [row("ana", 1)],
      [],
      [],
      // Step of ana.
      [link("ana", "kid")],
      [link("ana", "kid")],
      [],
      [row("ana", 1), row("kid", 1)],
      // Step of kid, visible only after ana's step.
      [link("kid", "grandkid")],
      [link("kid", "grandkid")],
      [],
      [row("kid", 1), row("grandkid")],
    );
    const state = await getTreeState("ana", ["kid", "ana", "ghost"]);
    expect(state?.loadedIds).toEqual(["ana", "kid"]);
    expect(Object.keys(state?.graph.persons ?? {}).sort()).toEqual(["ana", "grandkid", "kid"]);
  });
});
