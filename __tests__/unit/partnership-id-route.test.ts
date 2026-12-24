import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, PATCH } from "@/app/api/v1/partnerships/[id]/route";
import { getSession } from "@/lib/auth";
import { dbMock } from "../helpers/db-mock";
import {
  buildSession,
  getRequest,
  jsonRequest,
  rawRequest,
  routeContext,
} from "../helpers/request";
import { renderSql } from "../helpers/sql";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/db/client", async () => ({ db: (await import("../helpers/db-mock")).dbMock.db }));

const mockedGetSession = vi.mocked(getSession);
const PATH = "/api/v1/partnerships/union-1";
const ctx = routeContext("union-1");
const LOCK_RESULT: unknown[] = [];

function unionRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "union-1",
    personAId: "p-a",
    personBId: "p-b",
    startDate: "1975-01-01",
    startDatePrecision: "year",
    startDateNote: null,
    hasEnded: false,
    endDate: null,
    endDatePrecision: "unknown",
    endDateNote: null,
    ownerId: "owner-1",
    createdAt: new Date("2026-12-01T10:00:00Z"),
    updatedAt: new Date("2026-12-01T10:00:00Z"),
    deletedAt: null,
    ...overrides,
  };
}

function person(id: string, birthYear: number, deathYear?: number) {
  return {
    id,
    birthDate: `${birthYear}-01-01`,
    birthDatePrecision: "year",
    deathDate: deathYear ? `${deathYear}-01-01` : null,
    deathDatePrecision: deathYear ? "year" : "unknown",
  };
}

const PERSONS = [person("p-a", 1950), person("p-b", 1952, 2000)];

function patch(body: unknown) {
  return PATCH(jsonRequest(PATH, "PATCH", body), ctx);
}

beforeEach(() => {
  dbMock.reset();
  mockedGetSession.mockResolvedValue(buildSession());
});

describe("PATCH /api/v1/partnerships/:id", () => {
  it("returns 401 without a session", async () => {
    mockedGetSession.mockResolvedValue(null);
    expect((await patch({ startDateNote: "x" })).status).toBe(401);
    expect(dbMock.calls).toEqual([]);
  });

  it.each([
    ["an invalid field", { hasEnded: "yes" }],
    ["a member id", { personAId: "p-c" }],
    ["the owner", { ownerId: "other" }],
  ])("returns 400 for %s without touching the database", async (_what, body) => {
    expect((await patch(body)).status).toBe(400);
    expect(dbMock.calls).toEqual([]);
  });

  it("returns 400 for malformed JSON", async () => {
    expect((await PATCH(rawRequest(PATH, "PATCH", "{"), ctx)).status).toBe(400);
  });

  it("returns 404 when the union does not exist or was removed", async () => {
    dbMock.queue(LOCK_RESULT, []);
    const res = await patch({ startDateNote: "x" });
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
    const where = dbMock.calls.find((call) => call.method === "where");
    expect(renderSql(where?.args[0])).toContain('"partnerships"."deleted_at" is null');
  });

  it("returns 400 when the patch breaks a rule only once merged", async () => {
    dbMock.queue(LOCK_RESULT, [unionRow()]);
    const res = await patch({ endDateNote: "divorcio" });
    expect(res.status).toBe(400);
    expect((await res.json()).error.issues).toEqual([
      { path: ["endDate"], message: "partnerships.validation.endNotAllowed" },
    ]);
    expect(dbMock.methods()).not.toContain("update");
  });

  it("returns 400 when the end would be before the stored start", async () => {
    dbMock.queue(LOCK_RESULT, [unionRow()]);
    const res = await patch({ hasEnded: true, endDate: "1970-01-01", endDatePrecision: "year" });
    expect(res.status).toBe(400);
    expect((await res.json()).error.issues).toEqual([
      { path: ["endDate"], message: "partnerships.validation.endBeforeStart" },
    ]);
  });

  it.each([
    ["beforeBirth", { startDate: "1951-01-01" }, "startDate"],
    ["afterDeath", { hasEnded: true, endDate: "2004-01-01", endDatePrecision: "year" }, "endDate"],
  ])("returns 400 %s against the lives of the members", async (rule, body, field) => {
    dbMock.queue(LOCK_RESULT, [unionRow()], PERSONS);
    const res = await patch(body);
    expect(res.status).toBe(400);
    expect((await res.json()).error.issues).toEqual([
      { path: [field], message: `partnerships.validation.${rule}` },
    ]);
    expect(dbMock.methods()).not.toContain("update");
  });

  it("updates only the sent fields and hides internals", async () => {
    const body = { startDateNote: "Boda civil" };
    dbMock.queue(LOCK_RESULT, [unionRow()], PERSONS, [unionRow(body)]);
    const res = await patch(body);
    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data).toMatchObject({ id: "union-1", startDateNote: "Boda civil" });
    expect(data).not.toHaveProperty("ownerId");
    expect(data).not.toHaveProperty("deletedAt");
    expect(dbMock.calls).toContainEqual({ method: "set", args: [body] });
  });

  it("takes the tree lock, then the union and the members, inside a transaction", async () => {
    dbMock.queue(LOCK_RESULT, [unionRow()], PERSONS, [unionRow()]);
    await patch({ startDateNote: "x" });
    const methods = dbMock.methods();
    expect(methods.slice(0, 3)).toEqual(["transaction", "execute", "select"]);
    expect(dbMock.calls.filter((call) => call.method === "for")).toHaveLength(2);
  });

  it("returns the current union for an empty patch without updating", async () => {
    dbMock.queue(LOCK_RESULT, [unionRow()]);
    const res = await patch({});
    expect(res.status).toBe(200);
    expect((await res.json()).data.id).toBe("union-1");
    expect(dbMock.methods()).not.toContain("update");
  });

  it("maps a database failure to DB_ERROR", async () => {
    dbMock.queue(new Error("boom"));
    expect((await patch({ startDateNote: "x" })).status).toBe(500);
  });
});

describe("DELETE /api/v1/partnerships/:id", () => {
  const remove = () => DELETE(getRequest(PATH), ctx);

  it("returns 401 without a session and does not touch the database", async () => {
    mockedGetSession.mockResolvedValue(null);
    expect((await remove()).status).toBe(401);
    expect(dbMock.calls).toEqual([]);
  });

  it("returns 404 when the union does not exist or was already removed", async () => {
    dbMock.queue([]);
    const res = await remove();
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
  });

  it("soft-deletes only an active union and returns 204", async () => {
    dbMock.queue([{ id: "union-1" }]);
    expect((await remove()).status).toBe(204);
    const setCall = dbMock.calls.find((call) => call.method === "set");
    expect(setCall?.args[0]).toHaveProperty("deletedAt");
    const where = dbMock.calls.find((call) => call.method === "where");
    expect(renderSql(where?.args[0])).toContain('"partnerships"."deleted_at" is null');
    expect(dbMock.methods()).not.toContain("delete");
    expect(dbMock.methods()).not.toContain("execute");
  });

  it("maps a database failure to DB_ERROR", async () => {
    dbMock.queue(new Error("boom"));
    expect((await remove()).status).toBe(500);
  });
});
