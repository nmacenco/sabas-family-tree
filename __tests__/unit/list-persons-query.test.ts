import { describe, expect, it } from "vitest";
import {
  buildListHref,
  keptFilterParams,
  escapeLikePattern,
  parseListPersonsQuery,
  toUrlSearchParams,
} from "@/lib/persons/list-query";

describe("parseListPersonsQuery", () => {
  it("defaults to in-tree persons without search", () => {
    const parsed = parseListPersonsQuery(new URLSearchParams());
    expect(parsed.success && parsed.data).toEqual({ q: undefined, inTree: true });
  });

  it("trims the search and drops it when blank", () => {
    const trimmed = parseListPersonsQuery(new URLSearchParams("q=%20Ana%20"));
    const blank = parseListPersonsQuery(new URLSearchParams("q=%20%20"));
    expect(trimmed.success && trimmed.data.q).toBe("Ana");
    expect(blank.success && blank.data.q).toBeUndefined();
  });

  it("parses inTree=false", () => {
    const parsed = parseListPersonsQuery(new URLSearchParams("inTree=false"));
    expect(parsed.success && parsed.data.inTree).toBe(false);
  });

  it("rejects an invalid inTree value", () => {
    expect(parseListPersonsQuery(new URLSearchParams("inTree=maybe")).success).toBe(false);
  });

  it("rejects a search longer than 100 characters", () => {
    const params = new URLSearchParams({ q: "a".repeat(101) });
    expect(parseListPersonsQuery(params).success).toBe(false);
  });
});

describe("toUrlSearchParams", () => {
  it("keeps the first value of repeated keys and skips undefined", () => {
    const params = toUrlSearchParams({ q: ["Ana", "Luis"], page: "2", inTree: undefined });
    expect(params.toString()).toBe("q=Ana&page=2");
  });
});

describe("escapeLikePattern", () => {
  it("escapes LIKE wildcards and backslashes", () => {
    expect(escapeLikePattern("50%_a\\b")).toBe("50\\%\\_a\\\\b");
  });
});

describe("buildListHref", () => {
  it("omits defaults", () => {
    expect(buildListHref({ q: undefined, inTree: true }, 1)).toBe("/persons");
  });

  it("keeps filters and the page", () => {
    expect(buildListHref({ q: "Ana", inTree: false }, 3)).toBe(
      "/persons?q=Ana&inTree=false&page=3",
    );
  });
});

describe("keptFilterParams", () => {
  it("keeps only non-default filters", () => {
    expect(keptFilterParams({ q: "ana", inTree: true })).toEqual({});
    expect(keptFilterParams({ q: undefined, inTree: false })).toEqual({ inTree: "false" });
  });
});
