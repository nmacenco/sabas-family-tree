import { describe, expect, it } from "vitest";
import { z } from "zod/v4";
import { partialWithoutDefaults } from "@/lib/patch";

const createSchema = z.object({
  title: z.string().min(1),
  body: z.string().default(""),
});

describe("partialWithoutDefaults", () => {
  it("omits absent keys instead of injecting create defaults", () => {
    const update = partialWithoutDefaults(createSchema);
    const parsed = update.parse({ title: "x" });
    // `body` must NOT be present (no clobbering an unsent column).
    expect(parsed).toEqual({ title: "x" });
    expect("body" in parsed).toBe(false);
  });

  it("still validates provided fields", () => {
    const update = partialWithoutDefaults(createSchema);
    expect(() => update.parse({ title: "" })).toThrow();
  });

  it("keeps the inner validation of a field that had a default", () => {
    const update = partialWithoutDefaults(createSchema);
    expect(() => update.parse({ body: 42 })).toThrow();
    expect(update.parse({ body: "texto" })).toEqual({ body: "texto" });
  });
});
