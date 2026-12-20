// src/lib/persons/api-client.ts
// Browser calls to /api/v1/persons used by the client components. Responses are narrowed
// with Zod: the envelope is external input.
import { z } from "zod/v4";
import { issuesToFieldErrors, type FieldErrors } from "./form-values";
import type { CreatePersonPayload } from "./validators";

const API_BASE = "/api/v1/persons";

const successSchema = z.object({ ok: z.literal(true), data: z.object({ id: z.string() }) });
const errorSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    code: z.string(),
    issues: z
      .array(z.object({ path: z.array(z.union([z.string(), z.number()])), message: z.string() }))
      .optional(),
  }),
});

export type SaveResult =
  | { status: "saved"; id: string }
  | { status: "invalid"; fieldErrors: FieldErrors }
  | { status: "failed"; code: string };

export type DeleteResult = { status: "deleted" } | { status: "failed"; code: string };

/** Client-only code for a request that never reached the API (offline, DNS…). */
export const NETWORK_ERROR = "NETWORK_ERROR";

async function readApiError(res: Response): Promise<z.infer<typeof errorSchema>["error"]> {
  const parsed = errorSchema.safeParse(await res.json().catch(() => null));
  return parsed.success ? parsed.data.error : { code: "SERVER_ERROR" };
}

/** POST when `personId` is absent, PATCH otherwise. */
export async function savePerson(
  payload: CreatePersonPayload,
  personId?: string,
): Promise<SaveResult> {
  const res = await fetch(personId ? `${API_BASE}/${personId}` : API_BASE, {
    method: personId ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => null);
  if (!res) return { status: "failed", code: NETWORK_ERROR };
  if (res.ok) {
    const parsed = successSchema.safeParse(await res.json().catch(() => null));
    if (parsed.success) return { status: "saved", id: parsed.data.data.id };
    return { status: "failed", code: "SERVER_ERROR" };
  }
  const error = await readApiError(res);
  if (error.code === "VALIDATION_ERROR" && error.issues) {
    return { status: "invalid", fieldErrors: issuesToFieldErrors(error.issues) };
  }
  return { status: "failed", code: error.code };
}

export async function deletePerson(personId: string): Promise<DeleteResult> {
  const res = await fetch(`${API_BASE}/${personId}`, { method: "DELETE" }).catch(() => null);
  if (!res) return { status: "failed", code: NETWORK_ERROR };
  if (res.ok) return { status: "deleted" };
  const error = await readApiError(res);
  return { status: "failed", code: error.code };
}
