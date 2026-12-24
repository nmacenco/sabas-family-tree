import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/v1/partnerships/route";
import { getSession } from "@/lib/auth";
import { dbMock } from "../helpers/db-mock";
import { buildSession, jsonRequest, rawRequest } from "../helpers/request";
import { renderSql } from "../helpers/sql";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/db/client", async () => ({ db: (await import("../helpers/db-mock")).dbMock.db }));

const mockedGetSession = vi.mocked(getSession);
const PATH = "/api/v1/partnerships";
// Sent in reverse order: the core stores the smaller id first.
const BODY = { personAId: "p-b", personBId: "p-a" };
const PAIR = { personAId: "p-a", personBId: "p-b" };
const LOCK_RESULT: unknown[] = [];

type LifeYears = { birth?: number; death?: number };

function person(id: string, { birth, death }: LifeYears = {}) {
  return {
    id,
    birthDate: birth ? `${birth}-01-01` : null,
    birthDatePrecision: birth ? "year" : "unknown",
    deathDate: death ? `${death}-01-01` : null,
    deathDatePrecision: death ? "year" : "unknown",
  };
}

const PERSONS = [person("p-a", { birth: 1950 }), person("p-b", { birth: 1952, death: 2000 })];

function post(body: unknown = BODY) {
  return POST(jsonRequest(PATH, "POST", body));
}

function createdRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "union-1",
    ...PAIR,
    startDate: null,
    startDatePrecision: "unknown",
    startDateNote: null,
    hasEnded: false,
    endDate: null,
    endDatePrecision: "unknown",
    endDateNote: null,
    ownerId: "user-1",
    deletedAt: null,
    ...overrides,
  };
}

beforeEach(() => {
  dbMock.reset();
  mockedGetSession.mockResolvedValue(buildSession({ id: "user-1" }));
});

describe("POST /api/v1/partnerships", () => {
  it("returns 401 without a session", async () => {
    mockedGetSession.mockResolvedValue(null);
    expect((await post()).status).toBe(401);
    expect(dbMock.calls).toEqual([]);
  });

  it("returns 400 for an invalid body, malformed JSON or a forbidden field", async () => {
    expect((await post({ ...BODY, hasEnded: "yes" })).status).toBe(400);
    expect((await POST(rawRequest(PATH, "POST", "{"))).status).toBe(400);
    expect((await post({ ...BODY, ownerId: "other" })).status).toBe(400);
    expect(dbMock.calls).toEqual([]);
  });

  it.each([
    ["samePerson", { personAId: "p-a", personBId: "p-a" }, "personBId"],
    ["endNotAllowed", { ...BODY, endDateNote: "divorcio" }, "endDate"],
    [
      "endBeforeStart",
      {
        ...BODY,
        startDate: "1980-01-01",
        startDatePrecision: "year",
        hasEnded: true,
        endDate: "1975-01-01",
        endDatePrecision: "year",
      },
      "endDate",
    ],
  ])("returns 400 %s before touching the database", async (rule, body, field) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect((await res.json()).error.issues).toContainEqual(
      expect.objectContaining({ path: [field], message: `partnerships.validation.${rule}` }),
    );
    expect(dbMock.calls).toEqual([]);
  });

  it.each([
    ["first", [person("p-b")]],
    ["second", [person("p-a")]],
  ])("returns 404 when the %s person does not exist or is soft-deleted", async (_who, found) => {
    dbMock.queue(LOCK_RESULT, found);
    const res = await post();
    expect(res.status).toBe(404);
    const where = dbMock.calls.find((call) => call.method === "where");
    expect(renderSql(where?.args[0])).toContain('"persons"."deleted_at" is null');
    expect(dbMock.methods()).not.toContain("insert");
  });

  it("returns 409 when the pair already has an active union", async () => {
    dbMock.queue(LOCK_RESULT, PERSONS, [{ id: "union-0" }]);
    const res = await post();
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("DUPLICATE");
    expect(dbMock.methods()).not.toContain("insert");
  });

  it("looks for an active union of the canonical pair", async () => {
    dbMock.queue(LOCK_RESULT, PERSONS, [], [createdRow()]);
    await post();
    const duplicateWhere = dbMock.calls.filter((call) => call.method === "where")[1];
    expect(renderSql(duplicateWhere?.args[0])).toContain('"partnerships"."deleted_at" is null');
    expect(renderSql(duplicateWhere?.args[0])).toContain('"partnerships"."person_b_id"');
    expect(dbMock.calls).toContainEqual({ method: "limit", args: [1] });
  });

  it("maps a racing duplicate on the unique index to 409", async () => {
    const uniqueViolation = new Error("insert failed", { cause: { code: "23505" } });
    dbMock.queue(LOCK_RESULT, PERSONS, [], uniqueViolation);
    const res = await post();
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("DUPLICATE");
  });

  it.each([
    ["beforeBirth", { startDate: "1951-01-01", startDatePrecision: "year" }, "startDate"],
    [
      "afterDeath",
      { hasEnded: true, endDate: "2003-01-01", endDatePrecision: "approx" },
      "endDate",
    ],
  ])("returns 400 %s without inserting", async (rule, union, field) => {
    dbMock.queue(LOCK_RESULT, PERSONS, []);
    const res = await post({ ...BODY, ...union });
    expect(res.status).toBe(400);
    expect((await res.json()).error.issues).toEqual([
      { path: [field], message: `partnerships.validation.${rule}` },
    ]);
    expect(dbMock.methods()).not.toContain("insert");
  });

  it("creates the union with the canonical pair and the session user as owner", async () => {
    const union = { startDate: "1975-01-01", startDatePrecision: "year" };
    dbMock.queue(LOCK_RESULT, PERSONS, [], [createdRow(union)]);
    const res = await post({ ...BODY, ...union });
    expect(res.status).toBe(201);
    const { data } = await res.json();
    expect(data).toMatchObject({ id: "union-1", ...PAIR, ...union });
    expect(data).not.toHaveProperty("ownerId");
    expect(data).not.toHaveProperty("deletedAt");
    const values = dbMock.calls.find((call) => call.method === "values")?.args[0];
    expect(values).toMatchObject({ ...union, hasEnded: false, ...PAIR, ownerId: "user-1" });
  });

  it("takes the tree lock first, then locks both persons, inside a transaction", async () => {
    dbMock.queue(LOCK_RESULT, PERSONS, [], [createdRow()]);
    await post();
    expect(dbMock.methods().slice(0, 3)).toEqual(["transaction", "execute", "select"]);
    const lock = dbMock.calls.find((call) => call.method === "execute");
    expect(renderSql(lock?.args[0])).toContain("pg_advisory_xact_lock");
    expect(dbMock.calls).toContainEqual({ method: "for", args: ["update"] });
  });

  it("maps a database failure to DB_ERROR", async () => {
    dbMock.queue(new Error("boom"));
    expect((await post()).status).toBe(500);
  });
});
