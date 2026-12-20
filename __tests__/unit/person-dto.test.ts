import { describe, expect, it } from "vitest";
import { toPersonDto, toPersonListItem } from "@/lib/persons/dto";
import { buildPersonRow } from "../helpers/person-fixtures";

describe("toPersonDto", () => {
  it("does not expose ownerId nor deletedAt", () => {
    const dto = toPersonDto(buildPersonRow());
    expect(dto).not.toHaveProperty("ownerId");
    expect(dto).not.toHaveProperty("deletedAt");
    expect(dto).toMatchObject({ id: "person-1", givenName: "Ana", birthPlace: "Toledo" });
  });
});

describe("toPersonListItem", () => {
  it("builds the minimal list props", () => {
    const row = buildPersonRow({
      deathDate: "1999-01-01",
      deathDatePrecision: "approx",
      inTree: false,
    });
    expect(toPersonListItem(row)).toEqual({
      id: "person-1",
      name: "Ana García",
      isDoubtful: false,
      birthYear: "1950",
      deathYear: "~1999",
      inTree: false,
    });
  });
});
