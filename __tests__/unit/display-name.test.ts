import { describe, expect, it } from "vitest";
import { getDisplayName } from "@/lib/persons/display-name";

describe("getDisplayName", () => {
  it("joins given and family name when known", () => {
    expect(getDisplayName({ givenName: "Ana", familyName: "García", nameStatus: "known" })).toEqual(
      { name: "Ana García", isDoubtful: false },
    );
  });

  it("uses the only available part", () => {
    expect(getDisplayName({ givenName: null, familyName: "García", nameStatus: "known" })).toEqual({
      name: "García",
      isDoubtful: false,
    });
  });

  it("returns a null name for unknown, even with stored parts", () => {
    expect(getDisplayName({ givenName: "Ana", familyName: null, nameStatus: "unknown" })).toEqual({
      name: null,
      isDoubtful: false,
    });
  });

  it("flags doubtful names", () => {
    expect(
      getDisplayName({ givenName: "Clemente", familyName: null, nameStatus: "doubtful" }),
    ).toEqual({ name: "Clemente", isDoubtful: true });
  });

  it("returns a null name when the parts are blank", () => {
    expect(getDisplayName({ givenName: " ", familyName: null, nameStatus: "doubtful" })).toEqual({
      name: null,
      isDoubtful: true,
    });
  });
});
