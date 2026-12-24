import { afterEach, describe, expect, it, vi } from "vitest";
import { addPartnership } from "@/lib/partnerships/api-client";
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
