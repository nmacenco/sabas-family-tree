// src/lib/tree/api-client.ts
// Browser call to /api/v1/tree/descendants used by the canvas.
import { z } from "zod/v4";
import { NETWORK_ERROR, readApiError } from "@/lib/api-client";
import type { TreeGraph } from "./graph";
import { treeGraphSchema } from "./validators";

export type FetchDescendantsResult =
  { status: "loaded"; graph: TreeGraph } | { status: "failed"; code: string };

const responseSchema = z.object({ ok: z.literal(true), data: treeGraphSchema });

export async function fetchDescendants(personId: string): Promise<FetchDescendantsResult> {
  const search = new URLSearchParams({ personId });
  const res = await fetch(`/api/v1/tree/descendants?${search}`).catch(() => null);
  if (!res) return { status: "failed", code: NETWORK_ERROR };
  if (!res.ok) return { status: "failed", code: (await readApiError(res)).code };
  const parsed = responseSchema.safeParse(await res.json().catch(() => null));
  // The person must be in its own step: anything else is not an answer to this request.
  if (!parsed.success || !parsed.data.data.persons[personId]) {
    return { status: "failed", code: "SERVER_ERROR" };
  }
  return { status: "loaded", graph: parsed.data.data };
}
