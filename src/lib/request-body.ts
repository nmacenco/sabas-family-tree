// src/lib/request-body.ts

/**
 * Reads a JSON body for Zod validation. Malformed JSON becomes `undefined`, which the schema
 * rejects with VALIDATION_ERROR (400) instead of an unhandled 500.
 */
export async function readJsonBody(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}
