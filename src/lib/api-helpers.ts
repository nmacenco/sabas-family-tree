// src/lib/api-helpers.ts
import { NextResponse } from "next/server";
import { getSession, type Session } from "./auth";

// --- Response envelope helpers.
export function apiSuccess<T>(data: T) {
  return NextResponse.json({ ok: true, data }, { status: 200 });
}
export function apiCreated<T>(data: T) {
  return NextResponse.json({ ok: true, data }, { status: 201 });
}
export function apiNoContent() {
  return new NextResponse(null, { status: 204 });
}
export function apiError(code: string, message: string, status: number) {
  return NextResponse.json({ ok: false, error: { code, message } }, { status });
}
export function apiValidationError(issues: unknown) {
  return NextResponse.json(
    { ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid input", issues } },
    { status: 400 },
  );
}

// --- Auth gate: wraps a handler that needs a session.
export function withAuth<Args extends unknown[]>(
  handler: (session: Session, ...args: Args) => Promise<Response>,
) {
  return async (...args: Args): Promise<Response> => {
    const session = await getSession();
    if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);
    return handler(session, ...args);
  };
}

// --- Pagination: page/limit/offset, hardened against NaN/floats.
export function parsePagination(url: URL) {
  const rawPage = Number(url.searchParams.get("page"));
  const rawLimit = Number(url.searchParams.get("limit"));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(Math.floor(rawLimit), 100) : 25;
  return { page, limit, offset: (page - 1) * limit };
}
