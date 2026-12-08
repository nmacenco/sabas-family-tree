import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSession, type Session } from "@/lib/auth";
import {
  apiCreated,
  apiError,
  apiNoContent,
  apiSuccess,
  apiValidationError,
  parsePagination,
  withAuth,
} from "@/lib/api-helpers";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));

const mockedGetSession = vi.mocked(getSession);

describe("response envelope helpers", () => {
  it("apiSuccess returns 200 with the ok envelope", async () => {
    const res = apiSuccess({ id: 1 });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, data: { id: 1 } });
  });

  it("apiCreated returns 201 with the ok envelope", async () => {
    const res = apiCreated({ id: 2 });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ ok: true, data: { id: 2 } });
  });

  it("apiNoContent returns 204 with no body", async () => {
    const res = apiNoContent();
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
  });

  it("apiError returns the given code, message and status", async () => {
    const res = apiError("NOT_FOUND", "Missing", 404);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "Missing" },
    });
  });

  it("apiValidationError returns 400 VALIDATION_ERROR with the issues", async () => {
    const issues = [{ path: ["title"], message: "Required" }];
    const res = apiValidationError(issues);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "VALIDATION_ERROR", message: "Invalid input", issues },
    });
  });
});

describe("withAuth", () => {
  beforeEach(() => {
    mockedGetSession.mockReset();
  });

  it("returns 401 UNAUTHORIZED and does not call the handler without a session", async () => {
    mockedGetSession.mockResolvedValue(null);
    const handler = vi.fn<(session: Session, arg: string) => Promise<Response>>(async () =>
      apiSuccess({}),
    );
    const wrapped = withAuth(handler);

    const res = await wrapped("req-arg");

    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("UNAUTHORIZED");
    expect(handler).not.toHaveBeenCalled();
  });

  it("invokes the handler with the session and the original arguments", async () => {
    const session = { user: { id: "user-1", role: "member" } };
    mockedGetSession.mockResolvedValue(session);
    const handler = vi.fn<(session: Session, arg: string) => Promise<Response>>(async () =>
      apiSuccess({ ok: true }),
    );
    const wrapped = withAuth(handler);

    const res = await wrapped("req-arg");

    expect(res.status).toBe(200);
    expect(handler).toHaveBeenCalledWith(session, "req-arg");
  });
});

describe("parsePagination", () => {
  const at = (query: string) => parsePagination(new URL(`http://localhost/api?${query}`));

  it("uses page 1 and limit 25 when params are absent", () => {
    expect(at("")).toEqual({ page: 1, limit: 25, offset: 0 });
  });

  it("computes the offset from page and limit", () => {
    expect(at("page=3&limit=10")).toEqual({ page: 3, limit: 10, offset: 20 });
  });

  it("falls back to page 1 for NaN or values below 1", () => {
    expect(at("page=abc").page).toBe(1);
    expect(at("page=0").page).toBe(1);
    expect(at("page=-4").page).toBe(1);
  });

  it("floors fractional pages", () => {
    expect(at("page=2.9").page).toBe(2);
  });

  it("falls back to the default limit for NaN or values below 1", () => {
    expect(at("limit=abc").limit).toBe(25);
    expect(at("limit=0").limit).toBe(25);
  });

  it("caps the limit at 100 and floors fractional limits", () => {
    expect(at("limit=500").limit).toBe(100);
    expect(at("limit=7.8").limit).toBe(7);
  });
});
