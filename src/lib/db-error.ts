// src/lib/db-error.ts
import { apiError } from "./api-helpers";

/**
 * Map a thrown DB/domain error to a canonical API response.
 * Postgres unique violation (23505) -> DUPLICATE/409. Anything else -> DB_ERROR/500.
 * Never leak stack traces to the client.
 */
export function mapDbError(err: unknown): Response {
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = (err as { code?: string }).code;
    if (code === "23505") {
      return apiError("DUPLICATE", "Resource already exists", 409);
    }
  }
  return apiError("DB_ERROR", "Database error", 500);
}
