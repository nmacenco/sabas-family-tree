import { apiError } from "./api-helpers";

const UNIQUE_VIOLATION = "23505";

function hasCode(err: unknown, code: string): boolean {
  return typeof err === "object" && err !== null && "code" in err && err.code === code;
}

/**
 * Map a thrown DB/domain error to a canonical API response.
 * Postgres unique violation (23505) -> DUPLICATE/409. Anything else -> DB_ERROR/500.
 * Never leak stack traces to the client.
 */
export function mapDbError(err: unknown): Response {
  // Drizzle wraps driver errors in DrizzleQueryError; the Postgres code is in `cause`.
  const cause = err instanceof Error ? err.cause : undefined;
  if (hasCode(err, UNIQUE_VIOLATION) || hasCode(cause, UNIQUE_VIOLATION)) {
    return apiError("DUPLICATE", "Resource already exists", 409);
  }
  return apiError("DB_ERROR", "Database error", 500);
}
