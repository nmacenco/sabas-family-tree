import { beforeEach, describe, expect, it, vi } from "vitest";
import { toSiblingItem, type SiblingParentRow } from "@/lib/parent-child/dto";
import { getSiblings } from "@/lib/parent-child/queries";
import { buildSiblings } from "@/lib/parent-child/siblings";
import type { PersonListRow } from "@/lib/persons/dto";
import { dbMock } from "../helpers/db-mock";

vi.mock("@/db/client", async () => ({ db: (await import("../helpers/db-mock")).dbMock.db }));

function person(id: string, givenName = id): PersonListRow {
  return {
    id,
    givenName,
    familyName: "García",
    nameStatus: "known",
    birthDate: "1980-01-01",
    birthDatePrecision: "year",
    deathDate: null,
    deathDatePrecision: "unknown",
    inTree: true,
  };
}

function links(sibling: PersonListRow, ...parentIds: string[]): SiblingParentRow[] {
  return parentIds.map((parentId) => ({ person: sibling, parentId }));
}

const luis = person("luis", "Luis");
const marta = person("marta", "Marta");

describe("getSiblings", () => {
  beforeEach(() => dbMock.reset());

  it("skips database access when the profile has no parents", async () => {
    expect(await getSiblings("marta", [])).toEqual([]);
    expect(dbMock.calls).toEqual([]);
  });

  it("uses the profile's parent IDs even when a candidate has another parent", async () => {
    dbMock.queue(links(luis, "mom", "other-dad"));

    expect(await getSiblings("marta", ["mom"])).toEqual([
      { person: luis, kind: "half", sharedParentIds: ["mom"] },
    ]);
  });
});

describe("buildSiblings", () => {
  it("returns no siblings when the person has no parents", () => {
    expect(buildSiblings([], links(luis, "mom"))).toEqual([]);
  });

  it("marks a sibling with the same two parents as full", () => {
    expect(buildSiblings(["mom", "dad"], links(luis, "dad", "mom"))).toEqual([
      { person: luis, kind: "full", sharedParentIds: ["dad", "mom"] },
    ]);
  });

  it("marks a sibling sharing one of two parents as half", () => {
    expect(buildSiblings(["mom", "dad"], links(luis, "mom", "other-dad"))).toEqual([
      { person: luis, kind: "half", sharedParentIds: ["mom"] },
    ]);
  });

  it("marks a sibling as half when the person has a parent the sibling lacks", () => {
    expect(buildSiblings(["mom", "dad"], links(luis, "mom"))).toEqual([
      { person: luis, kind: "half", sharedParentIds: ["mom"] },
    ]);
  });

  it("counts as full when both have the same single registered parent", () => {
    expect(buildSiblings(["mom"], links(luis, "mom"))[0]?.kind).toBe("full");
  });

  it("marks as half a sibling with an extra adoptive parent", () => {
    expect(buildSiblings(["mom", "dad"], links(luis, "mom", "dad", "adoptive-mom"))).toEqual([
      { person: luis, kind: "half", sharedParentIds: ["mom", "dad"] },
    ]);
  });

  it("lists a sibling once even when sharing two parents", () => {
    expect(buildSiblings(["mom", "dad"], links(luis, "mom", "dad"))).toHaveLength(1);
  });

  it("keeps the input order", () => {
    const rows = [...links(marta, "mom"), ...links(luis, "mom")];
    expect(buildSiblings(["mom"], rows).map(({ person: p }) => p.id)).toEqual(["marta", "luis"]);
  });

  it("ignores candidates that share no parent with the person", () => {
    expect(buildSiblings(["mom"], links(luis, "stranger"))).toEqual([]);
  });
});

describe("toSiblingItem", () => {
  it("serializes the sibling with the minimal list props", () => {
    expect(toSiblingItem({ person: luis, kind: "half", sharedParentIds: ["mom"] })).toEqual({
      person: {
        id: "luis",
        name: "Luis García",
        isDoubtful: false,
        birthYear: "1980",
        deathYear: null,
        inTree: true,
      },
      kind: "half",
      sharedParentIds: ["mom"],
    });
  });
});
