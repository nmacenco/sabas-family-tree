// src/lib/partnerships/api-client.ts
// Browser calls to /api/v1/partnerships used by the client components. Responses are narrowed
// with Zod: the envelope is external input.
import { z } from "zod/v4";
import { NETWORK_ERROR, readApiError } from "@/lib/api-client";
import { issuesToPartnershipErrors, type PartnershipFieldErrors } from "./form-values";
import { toCanonicalPair } from "./rules";
import type { CreatePartnershipPayload, PartnershipUnionPayload } from "./validators";

const API_BASE = "/api/v1/partnerships";

export type SavePartnershipResult =
  | { status: "saved" }
  | { status: "invalid"; fieldErrors: PartnershipFieldErrors }
  | { status: "failed"; code: string };

export type RemovePartnershipResult = { status: "removed" } | { status: "failed"; code: string };

/** A 201 for the same pair: the API stores it in canonical order. */
async function matchesCreatedPartnership(res: Response, payload: CreatePartnershipPayload) {
  if (res.status !== 201) return false;
  const pair = toCanonicalPair(payload.personAId, payload.personBId);
  const schema = z.object({
    ok: z.literal(true),
    data: z.object({
      id: z.string().trim().min(1),
      personAId: z.literal(pair.personAId),
      personBId: z.literal(pair.personBId),
    }),
  });
  return schema.safeParse(await res.json().catch(() => null)).success;
}

/** A 200 for the same union. */
async function matchesUpdatedPartnership(res: Response, partnershipId: string) {
  if (res.status !== 200) return false;
  const schema = z.object({
    ok: z.literal(true),
    data: z.object({ id: z.literal(partnershipId) }),
  });
  return schema.safeParse(await res.json().catch(() => null)).success;
}

/** Failure of a POST or PATCH: field errors for VALIDATION_ERROR, the code otherwise. */
async function toSaveFailure(res: Response): Promise<SavePartnershipResult> {
  const error = await readApiError(res);
  if (error.code === "VALIDATION_ERROR" && error.issues) {
    return { status: "invalid", fieldErrors: issuesToPartnershipErrors(error.issues) };
  }
  return { status: "failed", code: error.code };
}

type SaveRequest = { url: string; method: "POST" | "PATCH"; body: unknown };

async function save(
  { url, method, body }: SaveRequest,
  isConfirmed: (res: Response) => Promise<boolean>,
): Promise<SavePartnershipResult> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  if (!res) return { status: "failed", code: NETWORK_ERROR };
  if (!res.ok) return toSaveFailure(res);
  return (await isConfirmed(res))
    ? { status: "saved" }
    : { status: "failed", code: "SERVER_ERROR" };
}

export function addPartnership(payload: CreatePartnershipPayload): Promise<SavePartnershipResult> {
  return save({ url: API_BASE, method: "POST", body: payload }, (res) =>
    matchesCreatedPartnership(res, payload),
  );
}

export function editPartnership(
  partnershipId: string,
  payload: PartnershipUnionPayload,
): Promise<SavePartnershipResult> {
  return save({ url: `${API_BASE}/${partnershipId}`, method: "PATCH", body: payload }, (res) =>
    matchesUpdatedPartnership(res, partnershipId),
  );
}

export async function removePartnership(partnershipId: string): Promise<RemovePartnershipResult> {
  const res = await fetch(`${API_BASE}/${partnershipId}`, { method: "DELETE" }).catch(() => null);
  if (!res) return { status: "failed", code: NETWORK_ERROR };
  if (res.status === 204) return { status: "removed" };
  const error = await readApiError(res);
  // Only the API can confirm that another editor already removed the union.
  if (res.status === 404 && error.code === "NOT_FOUND") return { status: "removed" };
  return { status: "failed", code: error.code };
}
