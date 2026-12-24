import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/v1/tree/descendants/route";
import { getSession } from "@/lib/auth";
import { dbMock } from "../helpers/db-mock";
import { buildSession, getRequest } from "../helpers/request";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/db/client", async () => ({ db: (await import("../helpers/db-mock")).dbMock.db }));

const mockedGetSession = vi.mocked(getSession);
const ID = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e";
const call = (query = `personId=${ID}`) => GET(getRequest(`/api/v1/tree/descendants?${query}`));

function personRow(id: string) {
  return {
    id,
    givenName: "Ana",
    familyName: "García",
    nameStatus: "known",
    birthDate: null,
    birthDatePrecision: "unknown",
    deathDate: null,
    deathDatePrecision: "unknown",
    inTree: true,
    birthDateNote: null,
    birthPlace: null,
    deathDateNote: null,
    deathPlace: null,
    childCount: 0,
  };
}

beforeEach(() => {
  dbMock.reset();
  mockedGetSession.mockResolvedValue(buildSession());
});

describe("GET /api/v1/tree/descendants", () => {
  it("returns 401 without a session and does not touch the database", async () => {
    mockedGetSession.mockResolvedValue(null);
    expect((await call()).status).toBe(401);
    expect(dbMock.calls).toHaveLength(0);
  });

  it.each(["", "personId=", "personId=not-a-uuid"])("returns 400 for %j", async (query) => {
    const res = await call(query);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("VALIDATION_ERROR");
    expect(dbMock.calls).toHaveLength(0);
  });

  it("returns 404 when the person does not exist or was deleted", async () => {
    dbMock.queue([], [], []);
    const res = await call();
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
  });

  it("returns the step as a graph", async () => {
    dbMock.queue([], [], [personRow(ID)]);
    const res = await call();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data.persons[ID]).toMatchObject({ id: ID, name: "Ana García", childCount: 0 });
    expect(body.data.persons[ID]).not.toHaveProperty("notes");
    expect(body.data).toMatchObject({ parentLinks: [], unions: [] });
  });

  it("maps a database failure to DB_ERROR", async () => {
    dbMock.queue(new Error("connection lost"));
    const res = await call();
    expect(res.status).toBe(500);
    expect((await res.json()).error.code).toBe("DB_ERROR");
  });
});
