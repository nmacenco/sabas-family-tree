import { afterEach, describe, expect, it, vi } from "vitest";
import { addPartnership, editPartnership, removePartnership } from "@/lib/partnerships/api-client";
import type { CreatePartnershipPayload } from "@/lib/partnerships/validators";

// Sent with the bigger id first: the API answers with the canonical order.
const payload: CreatePartnershipPayload = { personAId: "p-b", personBId: "p-a" };
const created = { ok: true, data: { id: "union-1", personAId: "p-a", personBId: "p-b" } };
const failed = { status: "failed", code: "SERVER_ERROR" };

function respond(response: Response) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
}

afterEach(() => vi.unstubAllGlobals());

describe("addPartnership", () => {
  it("accepts a created union for the same pair in canonical order", async () => {
    respond(Response.json(created, { status: 201 }));
    expect(await addPartnership(payload)).toEqual({ status: "saved" });
  });

  it.each([
    new Response("<html>Login</html>", { status: 201 }),
    Response.json(created, { status: 200 }),
    Response.json({ ok: true, data: {} }, { status: 201 }),
    Response.json({ ok: true, data: { ...created.data, personBId: "other" } }, { status: 201 }),
  ])("rejects unexpected success response %#", async (response) => {
    respond(response);
    expect(await addPartnership(payload)).toEqual(failed);
  });

  it("returns the first error of each field", async () => {
    const issues = [
      { path: ["startDate"], message: "partnerships.validation.beforeBirth" },
      { path: ["endDate"], message: "partnerships.validation.afterDeath" },
    ];
    const error = { code: "VALIDATION_ERROR", issues };
    respond(Response.json({ ok: false, error }, { status: 400 }));
    expect(await addPartnership(payload)).toEqual({
      status: "invalid",
      fieldErrors: {
        startDate: "partnerships.validation.beforeBirth",
        endDate: "partnerships.validation.afterDeath",
      },
    });
  });

  it("keeps the error code of other failures", async () => {
    respond(Response.json({ ok: false, error: { code: "DUPLICATE" } }, { status: 409 }));
    expect(await addPartnership(payload)).toEqual({ status: "failed", code: "DUPLICATE" });
  });

  it("reports a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    expect(await addPartnership(payload)).toEqual({ status: "failed", code: "NETWORK_ERROR" });
  });
});

describe("editPartnership", () => {
  const union = { startDate: "1975-01-01", startDatePrecision: "year" as const };

  it("accepts a 200 for the same union", async () => {
    respond(Response.json({ ok: true, data: { id: "union-1" } }, { status: 200 }));
    expect(await editPartnership("union-1", union)).toEqual({ status: "saved" });
  });

  it("sends a PATCH to the union", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({}, { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    await editPartnership("union-1", union);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/partnerships/union-1",
      expect.objectContaining({ method: "PATCH", body: JSON.stringify(union) }),
    );
  });

  it.each([
    Response.json({ ok: true, data: { id: "other" } }, { status: 200 }),
    new Response("<html>Login</html>", { status: 200 }),
  ])("rejects unexpected success response %#", async (response) => {
    respond(response);
    expect(await editPartnership("union-1", union)).toEqual(failed);
  });

  it("returns field errors and the not-found code", async () => {
    const issues = [{ path: ["endDate"], message: "partnerships.validation.endBeforeStart" }];
    respond(
      Response.json({ ok: false, error: { code: "VALIDATION_ERROR", issues } }, { status: 400 }),
    );
    expect(await editPartnership("union-1", union)).toEqual({
      status: "invalid",
      fieldErrors: { endDate: "partnerships.validation.endBeforeStart" },
    });
    respond(Response.json({ ok: false, error: { code: "NOT_FOUND" } }, { status: 404 }));
    expect(await editPartnership("union-1", union)).toEqual({
      status: "failed",
      code: "NOT_FOUND",
    });
  });
});

describe("removePartnership", () => {
  it("accepts a successful deletion", async () => {
    respond(new Response(null, { status: 204 }));
    expect(await removePartnership("union-1")).toEqual({ status: "removed" });
  });

  it("accepts an already removed union", async () => {
    respond(Response.json({ ok: false, error: { code: "NOT_FOUND" } }, { status: 404 }));
    expect(await removePartnership("union-1")).toEqual({ status: "removed" });
  });

  it("does not swallow HTML or a different error on 404", async () => {
    respond(new Response("<html>Login</html>", { status: 404 }));
    expect(await removePartnership("union-1")).toEqual(failed);
    respond(Response.json({ ok: false, error: { code: "SERVER_ERROR" } }, { status: 404 }));
    expect(await removePartnership("union-1")).toEqual(failed);
  });

  it("reports a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    expect(await removePartnership("union-1")).toEqual({ status: "failed", code: "NETWORK_ERROR" });
  });
});
