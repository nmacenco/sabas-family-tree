// src/lib/partnerships/api-client.ts
// Browser calls to /api/v1/partnerships used by the client components. Responses are narrowed
// with Zod: the envelope is external input.
import { z } from "zod/v4";
import { NETWORK_ERROR, readApiError } from "@/lib/api-client";
import { issuesToPartnershipErrors, type PartnershipFieldErrors } from "./form-values";
import { toCanonicalPair } from "./rules";
import type { CreatePartnershipPayload } from "./validators";

const API_BASE = "/api/v1/partnerships";

export type AddPartnershipResult =
  | { status: "saved" }
  | { status: "invalid"; fieldErrors: PartnershipFieldErrors }
  | { status: "failed"; code: string };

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

export async function addPartnership(
  payload: CreatePartnershipPayload,
): Promise<AddPartnershipResult> {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => null);
  if (!res) return { status: "failed", code: NETWORK_ERROR };
  if (res.ok) {
    return (await matchesCreatedPartnership(res, payload))
      ? { status: "saved" }
      : { status: "failed", code: "SERVER_ERROR" };
  }
  const error = await readApiError(res);
  if (error.code === "VALIDATION_ERROR" && error.issues) {
    return { status: "invalid", fieldErrors: issuesToPartnershipErrors(error.issues) };
  }
  return { status: "failed", code: error.code };
}
