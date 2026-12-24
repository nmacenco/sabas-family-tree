import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchDescendants } from "@/lib/tree/api-client";
import { treePerson } from "../helpers/tree-fixtures";

const graph = { persons: { ana: treePerson("ana") }, parentLinks: [], unions: [] };

function respond(response: Response | Error) {
  const fetchMock =
    response instanceof Error
      ? vi.fn().mockRejectedValue(response)
      : vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("fetchDescendants", () => {
  it("returns a valid graph and asks for the right person", async () => {
    const fetchMock = respond(Response.json({ ok: true, data: graph }));
    expect(await fetchDescendants("ana")).toEqual({ status: "loaded", graph });
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/tree/descendants?personId=ana");
  });

  it.each([
    new Response("<html>Login</html>", { status: 200 }),
    Response.json({ ok: true, data: { persons: {} } }),
    Response.json({ ok: true, data: { ...graph, persons: {} } }),
  ])("rejects an unexpected body %#", async (response) => {
    respond(response);
    expect(await fetchDescendants("ana")).toEqual({ status: "failed", code: "SERVER_ERROR" });
  });

  it("keeps the API error code", async () => {
    respond(Response.json({ ok: false, error: { code: "NOT_FOUND" } }, { status: 404 }));
    expect(await fetchDescendants("ana")).toEqual({ status: "failed", code: "NOT_FOUND" });
  });

  it("reports a network error", async () => {
    respond(new TypeError("offline"));
    expect(await fetchDescendants("ana")).toEqual({ status: "failed", code: "NETWORK_ERROR" });
  });
});
