// src/lib/patch.ts
import { z } from "zod/v4";

/** Shape of a create schema with every field optional and its `.default()` removed. */
export type PartialWithoutDefaultsShape<S extends z.ZodRawShape> = {
  [K in keyof S]: z.ZodOptional<S[K] extends z.ZodDefault<infer Inner> ? Inner : S[K]>;
};

/**
 * Build a PATCH schema from a create schema WITHOUT carrying over `.default()`s.
 * Plain `.partial()` would re-inject create defaults for absent keys and clobber
 * unsent columns. Use this for every update/PATCH schema.
 */
export function partialWithoutDefaults<T extends z.ZodObject<z.ZodRawShape>>(schema: T) {
  const shape: z.ZodRawShape = schema.shape;
  const stripped: Record<string, z.ZodTypeAny> = {};
  for (const key of Object.keys(shape)) {
    let field = shape[key] as z.ZodTypeAny;
    // Unwrap ZodDefault so absent keys stay absent.
    if (field instanceof z.ZodDefault) field = field.def.innerType as z.ZodTypeAny;
    stripped[key] = field.optional();
  }
  // The loop builds exactly PartialWithoutDefaultsShape; TS cannot follow the per-key mapping.
  return z.object(stripped) as unknown as z.ZodObject<PartialWithoutDefaultsShape<T["shape"]>>;
}
