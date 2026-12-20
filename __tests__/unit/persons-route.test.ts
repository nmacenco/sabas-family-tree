import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/v1/persons/route";
import { getSession } from "@/lib/auth";
import { dbMock } from "../helpers/db-mock";
import { buildPersonRow } from "../helpers/person-fixtures";
import { buildSession, getRequest, jsonRequest, rawRequest } from "../helpers/request";
import { renderSql } from "../helpers/sql";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/db/client", async () => ({ db: (await import("../helpers/db-mock")).dbMock.db }));

const mockedGetSession = vi.mocked(getSession);

beforeEach(() => {
  dbMock.reset();
  mockedGetSession.mockResolvedValue(buildSession({ id: "user-1" }));
});

function whereArgs(): string[] {
  return dbMock.calls.filter((call) => call.method === "where").map((c) => renderSql(c.args[0]));
}

describe("GET /api/v1/persons", () => {
  it("returns 401 without a session", async () => {
    mockedGetSession.mockResolvedValue(null);
    const res = await GET(getRequest("/api/v1/persons"));
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("UNAUTHORIZED");
  });

  it("returns 400 for an invalid query", async () => {
    const res = await GET(getRequest("/api/v1/persons?inTree=maybe"));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("VALIDATION_ERROR");
  });

  it("returns the paginated envelope", async () => {
    const item = { id: "person-1", givenName: "Ana", familyName: "García" };
    dbMock.queue([item], [{ total: 26 }]);
    const res = await GET(getRequest("/api/v1/persons?q=Ana&page=2&limit=10"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      data: { items: [item], page: 2, limit: 10, total: 26 },
    });
    expect(dbMock.calls).toContainEqual({ method: "limit", args: [10] });
    expect(dbMock.calls).toContainEqual({ method: "offset", args: [10] });
  });

  it("filters out soft-deleted persons and searches the full name", async () => {
    dbMock.queue([], [{ total: 0 }]);
    await GET(getRequest("/api/v1/persons?q=50%25"));
    const [listWhere] = whereArgs();
    expect(listWhere).toContain('"persons"."deleted_at" is null');
    expect(listWhere).toContain("concat_ws");
    expect(listWhere).toContain('"persons"."in_tree" = $');
  });

  it("maps a database failure to DB_ERROR", async () => {
    dbMock.queue(new Error("boom"), [{ total: 0 }]);
    const res = await GET(getRequest("/api/v1/persons"));
    expect(res.status).toBe(500);
    expect((await res.json()).error.code).toBe("DB_ERROR");
  });
});

describe("POST /api/v1/persons", () => {
  it("returns 401 without a session", async () => {
    mockedGetSession.mockResolvedValue(null);
    const res = await POST(jsonRequest("/api/v1/persons", "POST", { givenName: "Ana" }));
    expect(res.status).toBe(401);
  });

  it("returns 400 for a body that breaks a rule", async () => {
    const res = await POST(jsonRequest("/api/v1/persons", "POST", { familyName: "" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.issues[0]).toMatchObject({
      path: ["givenName"],
      message: "persons.validation.knownNameRequired",
    });
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await POST(rawRequest("/api/v1/persons", "POST", "{oops"));
    expect(res.status).toBe(400);
  });

  it("returns 400 when the body tries to set ownerId", async () => {
    const res = await POST(
      jsonRequest("/api/v1/persons", "POST", { givenName: "Ana", ownerId: "someone" }),
    );
    expect(res.status).toBe(400);
  });

  it("creates the person with the session user as owner and hides internals", async () => {
    dbMock.queue([buildPersonRow({ ownerId: "user-1" })]);
    const res = await POST(jsonRequest("/api/v1/persons", "POST", { givenName: "Ana" }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data).toMatchObject({ id: "person-1", givenName: "Ana" });
    expect(body.data).not.toHaveProperty("ownerId");
    const valuesCall = dbMock.calls.find((call) => call.method === "values");
    expect(valuesCall?.args[0]).toMatchObject({ givenName: "Ana", ownerId: "user-1" });
  });

  it("maps a database error to DB_ERROR/500", async () => {
    dbMock.queue(Object.assign(new Error("fk"), { code: "23503" }));
    const res = await POST(jsonRequest("/api/v1/persons", "POST", { givenName: "Ana" }));
    expect(res.status).toBe(500);
    expect((await res.json()).error.code).toBe("DB_ERROR");
  });
});
