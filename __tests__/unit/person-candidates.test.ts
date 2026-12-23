import { beforeEach, describe, expect, it, vi } from "vitest";
import { candidatePagination, findCandidates } from "@/lib/persons/candidates";
import { dbMock } from "../helpers/db-mock";
import { renderSql } from "../helpers/sql";

vi.mock("@/db/client", async () => ({ db: (await import("../helpers/db-mock")).dbMock.db }));

const href = (q: string | undefined, page: number) => `/pick?q=${q ?? ""}&page=${page}`;

function search(query: string) {
  return { search: new URLSearchParams(query), excludeIds: ["me", "partner"], href };
}

beforeEach(() => dbMock.reset());

describe("candidatePagination", () => {
  it("reads the page with a fixed page size", () => {
    expect(candidatePagination(new URLSearchParams("page=2"))).toEqual({
      page: 2,
      limit: 25,
      offset: 25,
    });
  });

  it("ignores the limit and invalid page numbers", () => {
    expect(candidatePagination(new URLSearchParams("page=-2&limit=1"))).toEqual({
      page: 1,
      limit: 25,
      offset: 0,
    });
  });
});

describe("findCandidates", () => {
  it("returns the page with links that keep the search", async () => {
    dbMock.queue([{ id: "p1" }], [{ total: 60 }]);
    const result = await findCandidates(search("q=Ana&page=2"));
    expect(result).toEqual({
      status: "ok",
      items: [{ id: "p1" }],
      q: "Ana",
      page: 2,
      totalPages: 3,
      currentHref: "/pick?q=Ana&page=2",
      previousHref: "/pick?q=Ana&page=1",
      nextHref: "/pick?q=Ana&page=3",
    });
  });

  it("excludes the given persons and soft-deleted ones", async () => {
    dbMock.queue([], [{ total: 0 }]);
    await findCandidates(search(""));
    const where = renderSql(dbMock.calls.find((call) => call.method === "where")?.args[0]);
    expect(where).toContain('"persons"."deleted_at" is null');
    expect(where).toContain('"persons"."id" not in');
  });

  it("points to the last page when the page no longer exists", async () => {
    dbMock.queue([], [{ total: 30 }]);
    expect(await findCandidates(search("page=5"))).toEqual({
      status: "outOfRange",
      lastPageHref: "/pick?q=&page=2",
    });
  });

  it("ignores an invalid search text", async () => {
    dbMock.queue([], [{ total: 0 }]);
    const result = await findCandidates(search(`q=${"x".repeat(101)}`));
    expect(result).toMatchObject({
      status: "ok",
      q: undefined,
      previousHref: null,
      nextHref: null,
    });
  });
});
