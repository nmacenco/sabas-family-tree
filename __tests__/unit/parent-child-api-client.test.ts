import { afterEach, describe, expect, it, vi } from "vitest";
import { createLink, removeLink } from "@/lib/parent-child/api-client";
import type { CreateParentChildInput } from "@/lib/parent-child/validators";

const link: CreateParentChildInput = { childId: "c", parentId: "p", kind: "biological" };
const created = { ok: true, data: { id: "link", ...link } };
const failed = { status: "failed", code: "SERVER_ERROR" };

function respond(response: Response) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
}

afterEach(() => vi.unstubAllGlobals());

describe("createLink", () => {
  it("accepts a created link matching the request", async () => {
    respond(Response.json(created, { status: 201 }));
    expect(await createLink(link)).toEqual({ status: "saved" });
  });

  it.each([
    new Response("<html>Login</html>", { status: 201 }),
    Response.json(created, { status: 200 }),
    Response.json({ ok: true, data: {} }, { status: 201 }),
    Response.json({ ok: true, data: { ...created.data, parentId: "other" } }, { status: 201 }),
  ])("rejects unexpected success response %#", async (response) => {
    respond(response);
    expect(await createLink(link)).toEqual(failed);
  });

  it("keeps the validation key from the API", async () => {
    const key = "parentChild.validation.cycle";
    const error = { code: "VALIDATION_ERROR", issues: [{ path: ["parentId"], message: key }] };
    respond(Response.json({ ok: false, error }, { status: 400 }));
    expect(await createLink(link)).toEqual({ status: "invalid", key });
  });
});

describe("removeLink", () => {
  it("accepts a successful deletion", async () => {
    respond(new Response(null, { status: 204 }));
    expect(await removeLink("link")).toEqual({ status: "removed" });
  });

  it("accepts an already removed link", async () => {
    const error = { code: "NOT_FOUND", message: "Link not found" };
    respond(Response.json({ ok: false, error }, { status: 404 }));
    expect(await removeLink("link")).toEqual({ status: "removed" });
  });

  it.each([200, 201, 404])("rejects HTML with status %i", async (status) => {
    respond(new Response("<html>Login</html>", { status }));
    expect(await removeLink("link")).toEqual(failed);
  });

  it("does not swallow a different error on 404", async () => {
    const error = { code: "SERVER_ERROR" };
    respond(Response.json({ ok: false, error }, { status: 404 }));
    expect(await removeLink("link")).toEqual(failed);
  });
});
