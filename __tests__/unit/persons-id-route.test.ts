import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, GET, PATCH } from "@/app/api/v1/persons/[id]/route";
import { getSession } from "@/lib/auth";
import { dbMock } from "../helpers/db-mock";
import { buildPersonRow } from "../helpers/person-fixtures";
import { buildSession, getRequest, jsonRequest, routeContext } from "../helpers/request";
import { renderSql } from "../helpers/sql";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/db/client", async () => ({ db: (await import("../helpers/db-mock")).dbMock.db }));

const mockedGetSession = vi.mocked(getSession);
const PATH = "/api/v1/persons/person-1";
const ctx = routeContext("person-1");

beforeEach(() => {
  dbMock.reset();
  mockedGetSession.mockResolvedValue(buildSession());
});

describe("GET /api/v1/persons/:id", () => {
  it("returns 401 without a session", async () => {
    mockedGetSession.mockResolvedValue(null);
    expect((await GET(getRequest(PATH), ctx)).status).toBe(401);
  });

  it("returns 404 when the person does not exist or is soft-deleted", async () => {
    dbMock.queue([]);
    const res = await GET(getRequest(PATH), ctx);
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
    const where = dbMock.calls.find((call) => call.method === "where");
    expect(renderSql(where?.args[0])).toContain('"persons"."deleted_at" is null');
  });

  it("returns the person without internals", async () => {
    dbMock.queue([buildPersonRow()]);
    const res = await GET(getRequest(PATH), ctx);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toMatchObject({ id: "person-1", givenName: "Ana" });
    expect(body.data).not.toHaveProperty("ownerId");
    expect(body.data).not.toHaveProperty("deletedAt");
  });

  it("maps a database failure to DB_ERROR", async () => {
    dbMock.queue(new Error("boom"));
    expect((await GET(getRequest(PATH), ctx)).status).toBe(500);
  });
});

describe("PATCH /api/v1/persons/:id", () => {
  it("returns 401 without a session", async () => {
    mockedGetSession.mockResolvedValue(null);
    expect((await PATCH(jsonRequest(PATH, "PATCH", { notes: "x" }), ctx)).status).toBe(401);
  });

  it("returns 400 for an invalid body", async () => {
    const res = await PATCH(jsonRequest(PATH, "PATCH", { nameStatus: "maybe" }), ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 400 when the body tries to set deletedAt", async () => {
    const res = await PATCH(jsonRequest(PATH, "PATCH", { deletedAt: null }), ctx);
    expect(res.status).toBe(400);
  });

  it("returns 404 when the person does not exist or is soft-deleted", async () => {
    dbMock.queue([]);
    const res = await PATCH(jsonRequest(PATH, "PATCH", { notes: "x" }), ctx);
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
  });

  it("returns 400 when the patch breaks a rule once merged with the record", async () => {
    // Tree lock first: the patch sends a life date.
    dbMock.queue([], [buildPersonRow({ birthDate: "1950-01-01", birthDatePrecision: "year" })]);
    const patch = { deathDate: "1940-01-01", deathDatePrecision: "year" };
    const res = await PATCH(jsonRequest(PATH, "PATCH", patch), ctx);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.issues).toEqual([
      { path: ["deathDate"], message: "persons.validation.deathBeforeBirth" },
    ]);
    expect(dbMock.methods()).not.toContain("update");
  });

  it("locks the row and updates only the sent fields", async () => {
    dbMock.queue([buildPersonRow()], [buildPersonRow({ notes: "Nueva nota" })]);
    const res = await PATCH(jsonRequest(PATH, "PATCH", { notes: "Nueva nota" }), ctx);
    expect(res.status).toBe(200);
    expect((await res.json()).data.notes).toBe("Nueva nota");
    expect(dbMock.calls).toContainEqual({ method: "for", args: ["update"] });
    expect(dbMock.calls).toContainEqual({ method: "set", args: [{ notes: "Nueva nota" }] });
  });

  it("returns the current person for an empty patch without updating", async () => {
    dbMock.queue([buildPersonRow()]);
    const res = await PATCH(jsonRequest(PATH, "PATCH", {}), ctx);
    expect(res.status).toBe(200);
    expect(dbMock.methods()).not.toContain("update");
  });
});

describe("PATCH /api/v1/persons/:id birth order of biological relatives", () => {
  const patch = { birthDate: "1980-01-01", birthDatePrecision: "year" };
  const request = () => jsonRequest(PATH, "PATCH", patch);
  const conflict = [{ path: ["birthDate"], message: "persons.validation.birthOrderConflict" }];

  function relativeBornIn(year: number) {
    const person = { birthDate: `${year}-01-01`, birthDatePrecision: "year" };
    return { linkId: "link-1", kind: "biological", person };
  }

  it("returns 400 when a biological parent would be younger", async () => {
    dbMock.queue([], [buildPersonRow()], [relativeBornIn(1985)], []);
    const res = await PATCH(request(), ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error.issues).toEqual(conflict);
    expect(dbMock.methods()).not.toContain("update");
  });

  it("returns 400 when a biological child would be older", async () => {
    dbMock.queue([], [buildPersonRow()], [], [relativeBornIn(1975)]);
    const res = await PATCH(request(), ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error.issues).toEqual(conflict);
  });

  it("takes the tree lock before the row lock and updates a coherent date", async () => {
    dbMock.queue(
      [],
      [buildPersonRow()],
      [relativeBornIn(1950)],
      [relativeBornIn(2005)],
      [],
      [buildPersonRow({ birthDate: "1980-01-01", birthDatePrecision: "year" })],
    );
    const res = await PATCH(request(), ctx);
    expect(res.status).toBe(200);
    const methods = dbMock.methods();
    expect(methods.indexOf("execute")).toBeGreaterThan(-1);
    expect(methods.indexOf("execute")).toBeLessThan(methods.indexOf("for"));
  });

  it("does not take the tree lock when the birth date is not sent", async () => {
    dbMock.queue([buildPersonRow()], [buildPersonRow({ notes: "x" })]);
    await PATCH(jsonRequest(PATH, "PATCH", { notes: "x" }), ctx);
    expect(dbMock.methods()).not.toContain("execute");
  });
});

describe("PATCH /api/v1/persons/:id life dates against partnerships", () => {
  const union = {
    startDate: "1975-01-01",
    startDatePrecision: "year",
    endDate: "1990-05-10",
    endDatePrecision: "exact",
  };
  const birthPatch = { birthDate: "1980-01-01", birthDatePrecision: "year" };
  const deathPatch = { deathDate: "1985-01-01", deathDatePrecision: "approx" };

  it("returns 400 when the new birth is after the start of a union", async () => {
    dbMock.queue([], [buildPersonRow()], [], [], [union]);
    const res = await PATCH(jsonRequest(PATH, "PATCH", birthPatch), ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error.issues).toEqual([
      { path: ["birthDate"], message: "persons.validation.partnershipBeforeBirth" },
    ]);
    expect(dbMock.methods()).not.toContain("update");
  });

  it("returns 400 when the new death is before the end of a union", async () => {
    dbMock.queue([], [buildPersonRow()], [union]);
    const res = await PATCH(jsonRequest(PATH, "PATCH", deathPatch), ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error.issues).toEqual([
      { path: ["deathDate"], message: "persons.validation.partnershipAfterDeath" },
    ]);
    expect(dbMock.methods()).not.toContain("update");
  });

  it("takes the tree lock and reads only the active unions of the person", async () => {
    const updated = buildPersonRow({ deathDate: "1995-01-01", deathDatePrecision: "year" });
    dbMock.queue([], [buildPersonRow()], [union], [updated]);
    const patch = { deathDate: "1995-01-01", deathDatePrecision: "year" };
    const res = await PATCH(jsonRequest(PATH, "PATCH", patch), ctx);
    expect(res.status).toBe(200);
    const methods = dbMock.methods();
    expect(methods.indexOf("execute")).toBeLessThan(methods.indexOf("for"));
    const periodsWhere = renderSql(
      dbMock.calls.filter((call) => call.method === "where")[1]?.args[0],
    );
    expect(periodsWhere).toContain('"partnerships"."deleted_at" is null');
    expect(periodsWhere).toContain('"partnerships"."person_a_id"');
    expect(periodsWhere).toContain('"partnerships"."person_b_id"');
  });
});

describe("DELETE /api/v1/persons/:id", () => {
  it("returns 401 without a session", async () => {
    mockedGetSession.mockResolvedValue(null);
    expect((await DELETE(getRequest(PATH), ctx)).status).toBe(401);
  });

  it("returns 404 when the person does not exist or is soft-deleted", async () => {
    dbMock.queue([]);
    const res = await DELETE(getRequest(PATH), ctx);
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
  });

  it("returns 409 HAS_RELATIONSHIPS when an active parent_child link exists", async () => {
    dbMock.queue([{ id: "person-1" }], [{ id: "link-1" }], []);
    const res = await DELETE(getRequest(PATH), ctx);
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("HAS_RELATIONSHIPS");
    expect(dbMock.methods()).not.toContain("update");
  });

  it("returns 409 HAS_RELATIONSHIPS when an active partnership exists", async () => {
    dbMock.queue([{ id: "person-1" }], [], [{ id: "partnership-1" }]);
    const res = await DELETE(getRequest(PATH), ctx);
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("HAS_RELATIONSHIPS");
  });

  it("only counts active links of the person", async () => {
    dbMock.queue([{ id: "person-1" }], [], [], []);
    await DELETE(getRequest(PATH), ctx);
    const [, linkWhere, partnershipWhere] = dbMock.calls
      .filter((call) => call.method === "where")
      .map((call) => renderSql(call.args[0]));
    expect(linkWhere).toContain('"parent_child"."deleted_at" is null');
    expect(linkWhere).toContain('"parent_child"."child_id"');
    expect(linkWhere).toContain('"parent_child"."parent_id"');
    expect(partnershipWhere).toContain('"partnerships"."deleted_at" is null');
    expect(partnershipWhere).toContain('"partnerships"."person_b_id"');
  });

  it("soft-deletes the person and returns 204", async () => {
    dbMock.queue([{ id: "person-1" }], [], [], []);
    const res = await DELETE(getRequest(PATH), ctx);
    expect(res.status).toBe(204);
    const setCall = dbMock.calls.find((call) => call.method === "set");
    expect(setCall?.args[0]).toHaveProperty("deletedAt");
    expect(dbMock.calls).toContainEqual({ method: "for", args: ["update"] });
  });
});
