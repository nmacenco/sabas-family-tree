import { describe, expect, it } from "vitest";
import { toTreePersonItem, type TreePersonRow } from "@/lib/tree/dto";
import { buildPersonRow } from "../helpers/person-fixtures";

function treeRow(): TreePersonRow & { notes: string; ownerId: string } {
  return {
    ...buildPersonRow({ birthDateNote: "hacia junio", deathPlace: "Madrid" }),
    notes: "private",
    ownerId: "owner-1",
  };
}

describe("toTreePersonItem", () => {
  it("builds the card props and the panel details", () => {
    expect(toTreePersonItem(treeRow(), 3)).toEqual({
      id: "person-1",
      name: "Ana García",
      isDoubtful: false,
      birthYear: "1950",
      deathYear: null,
      inTree: true,
      details: {
        birth: { date: "1950-06-12", precision: "exact" },
        birthNote: "hacia junio",
        birthPlace: "Toledo",
        death: { date: null, precision: "unknown" },
        deathNote: null,
        deathPlace: "Madrid",
      },
      childCount: 3,
    });
  });

  it("never exposes notes nor authorship", () => {
    const item = toTreePersonItem(treeRow(), 0);
    expect(JSON.stringify(item)).not.toContain("private");
    expect(item).not.toHaveProperty("ownerId");
    expect(item).not.toHaveProperty("notes");
  });
});
