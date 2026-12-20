import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE } from "@/app/api/v1/parent-child/[id]/route";
import { getSession } from "@/lib/auth";
import { dbMock } from "../helpers/db-mock";
import { buildSession, getRequest, routeContext } from "../helpers/request";
import { renderSql } from "../helpers/sql";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/db/client", async () => ({ db: (await import("../helpers/db-mock")).dbMock.db }));

const mockedGetSession = vi.mocked(getSession);
const PATH = "/api/v1/parent-child/link-1";
const remove = () => DELETE(getRequest(PATH), routeContext("link-1"));

beforeEach(() => {
  dbMock.reset();
  mockedGetSession.mockResolvedValue(buildSession());
});

describe("DELETE /api/v1/parent-child/:id", () => {
  it("returns 401 without a session and does not touch the database", async () => {
    mockedGetSession.mockResolvedValue(null);
    expect((await remove()).status).toBe(401);
    expect(dbMock.calls).toHaveLength(0);
  });

  it("returns 404 when the link does not exist or was already removed", async () => {
    dbMock.queue([]);
    const res = await remove();
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
  });

  it("soft-deletes the link and returns 204", async () => {
    dbMock.queue([{ id: "link-1" }]);
    expect((await remove()).status).toBe(204);
    const setCall = dbMock.calls.find((call) => call.method === "set");
    expect(setCall?.args[0]).toHaveProperty("deletedAt");
    expect(dbMock.methods()).not.toContain("delete");
  });

  it("only updates the active link with that id", async () => {
    dbMock.queue([{ id: "link-1" }]);
    await remove();
    const where = renderSql(dbMock.calls.find((call) => call.method === "where")?.args[0]);
    expect(where).toContain('"parent_child"."id" = $1');
    expect(where).toContain('"parent_child"."deleted_at" is null');
  });

  it("maps a database failure to DB_ERROR", async () => {
    dbMock.queue(new Error("boom"));
    const res = await remove();
    expect(res.status).toBe(500);
    expect((await res.json()).error.code).toBe("DB_ERROR");
  });
});
