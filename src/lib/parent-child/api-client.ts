// src/lib/parent-child/api-client.ts
// Browser calls to /api/v1/parent-child used by the client components.
import { z } from "zod/v4";
import { NETWORK_ERROR, readApiError } from "@/lib/api-client";
import { toLinkValidationKey, type LinkValidationKey } from "./validation-keys";
import type { CreateParentChildInput } from "./validators";

async function matchesCreatedLink(res: Response, link: CreateParentChildInput) {
  if (res.status !== 201) return false;
  const schema = z.object({
    ok: z.literal(true),
    data: z.object({
      id: z.string().trim().min(1),
      childId: z.literal(link.childId),
      parentId: z.literal(link.parentId),
      kind: z.literal(link.kind),
    }),
  });
  return schema.safeParse(await res.json().catch(() => null)).success;
}

const API_BASE = "/api/v1/parent-child";

export type CreateLinkResult =
  | { status: "saved" }
  | { status: "invalid"; key: LinkValidationKey }
  | { status: "failed"; code: string };

export type RemoveLinkResult = { status: "removed" } | { status: "failed"; code: string };

export async function createLink(link: CreateParentChildInput): Promise<CreateLinkResult> {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(link),
  }).catch(() => null);
  if (!res) return { status: "failed", code: NETWORK_ERROR };
  if (res.ok) {
    return (await matchesCreatedLink(res, link))
      ? { status: "saved" }
      : { status: "failed", code: "SERVER_ERROR" };
  }
  const error = await readApiError(res);
  if (error.code === "VALIDATION_ERROR") {
    return { status: "invalid", key: toLinkValidationKey(error.issues?.[0]?.message) };
  }
  return { status: "failed", code: error.code };
}

export async function removeLink(linkId: string): Promise<RemoveLinkResult> {
  const res = await fetch(`${API_BASE}/${linkId}`, { method: "DELETE" }).catch(() => null);
  if (!res) return { status: "failed", code: NETWORK_ERROR };
  if (res.status === 204) return { status: "removed" };
  const error = await readApiError(res);
  // Only the API can confirm that another editor already removed the link.
  if (res.status === 404 && error.code === "NOT_FOUND") return { status: "removed" };
  return { status: "failed", code: error.code };
}
