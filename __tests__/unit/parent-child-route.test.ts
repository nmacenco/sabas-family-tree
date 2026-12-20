import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/v1/parent-child/route";
import { getSession } from "@/lib/auth";
import { dbMock } from "../helpers/db-mock";
import { buildSession, jsonRequest, rawRequest } from "../helpers/request";
import { renderSql } from "../helpers/sql";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/db/client", async () => ({ db: (await import("../helpers/db-mock")).dbMock.db }));

const mockedGetSession = vi.mocked(getSession);
const PATH = "/api/v1/parent-child";
const BODY = { childId: "c", parentId: "p", kind: "biological" };
const LOCK_RESULT: unknown[] = [];

function person(id: string, birthYear: number) {
  return { id, birthDate: `${birthYear}-01-01`, birthDatePrecision: "year" };
}

const PERSONS = [person("c", 1980), person("p", 1950)];

function post(body: unknown = BODY) {
  return POST(jsonRequest(PATH, "POST", body));
}

beforeEach(() => {
  dbMock.reset();
  mockedGetSession.mockResolvedValue(buildSession({ id: "user-1" }));
});

describe("POST /api/v1/parent-child", () => {
  it("returns 401 without a session", async () => {
    mockedGetSession.mockResolvedValue(null);
    expect((await post()).status).toBe(401);
    expect(dbMock.calls).toEqual([]);
  });

  it("returns 400 for an invalid body, malformed JSON or a forbidden field", async () => {
    expect((await post({ ...BODY, kind: "cousin" })).status).toBe(400);
    expect((await POST(rawRequest(PATH, "POST", "{"))).status).toBe(400);
    expect((await post({ ...BODY, ownerId: "other" })).status).toBe(400);
    expect(dbMock.calls).toEqual([]);
  });

  it.each([
    ["child", [person("p", 1950)]],
    ["parent", [person("c", 1980)]],
  ])("returns 404 when the %s does not exist or is soft-deleted", async (_who, found) => {
    dbMock.queue(LOCK_RESULT, found);
    const res = await post();
    expect(res.status).toBe(404);
    const where = dbMock.calls.find((call) => call.method === "where");
    expect(renderSql(where?.args[0])).toContain('"persons"."deleted_at" is null');
  });

  it("returns 409 when the link already exists", async () => {
    dbMock.queue(LOCK_RESULT, PERSONS, [{ ...BODY, kind: "step" }]);
    const res = await post();
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("DUPLICATE");
    expect(dbMock.methods()).not.toContain("insert");
  });

  it.each([
    [
      "tooManyBiologicalParents",
      PERSONS,
      [
        { childId: "c", parentId: "x", kind: "biological" },
        { childId: "c", parentId: "y", kind: "biological" },
      ],
    ],
    ["birthOrderConflict", [person("c", 1980), person("p", 1990)], []],
    ["cycle", PERSONS, [{ childId: "p", parentId: "c", kind: "adoptive" }]],
  ])("returns 400 %s without inserting", async (rule, persons, links) => {
    dbMock.queue(LOCK_RESULT, persons, links);
    const res = await post();
    expect(res.status).toBe(400);
    expect((await res.json()).error.issues).toEqual([
      { path: ["parentId"], message: `parentChild.validation.${rule}` },
    ]);
    expect(dbMock.methods()).not.toContain("insert");
  });

  it("creates the link with the session user as owner and hides internals", async () => {
    const row = { id: "link-1", ...BODY, ownerId: "user-1", deletedAt: null };
    dbMock.queue(LOCK_RESULT, PERSONS, [], [row]);
    const res = await post();
    expect(res.status).toBe(201);
    expect((await res.json()).data).toEqual({ id: "link-1", ...BODY });
    expect(dbMock.calls).toContainEqual({
      method: "values",
      args: [{ ...BODY, ownerId: "user-1" }],
    });
  });

  it("takes the tree lock first, then locks both persons, inside a transaction", async () => {
    dbMock.queue(LOCK_RESULT, PERSONS, [], [{ id: "link-1", ...BODY }]);
    await post();
    expect(dbMock.methods().slice(0, 3)).toEqual(["transaction", "execute", "select"]);
    const lock = dbMock.calls.find((call) => call.method === "execute");
    expect(renderSql(lock?.args[0])).toContain("pg_advisory_xact_lock");
    expect(dbMock.calls).toContainEqual({ method: "for", args: ["update"] });
  });

  it("only considers active links", async () => {
    dbMock.queue(LOCK_RESULT, PERSONS, [], [{ id: "link-1", ...BODY }]);
    await post();
    const linksWhere = dbMock.calls.filter((call) => call.method === "where")[1];
    expect(renderSql(linksWhere?.args[0])).toContain('"parent_child"."deleted_at" is null');
  });

  it("maps a database failure to DB_ERROR", async () => {
    dbMock.queue(new Error("boom"));
    expect((await post()).status).toBe(500);
  });
});
