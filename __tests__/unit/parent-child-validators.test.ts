import { describe, expect, it } from "vitest";
import { toLinkValidationKey } from "@/lib/parent-child/validation-keys";
import { createParentChildSchema } from "@/lib/parent-child/validators";

const VALID = { childId: "c", parentId: "p", kind: "biological" };

function firstMessage(input: unknown): string | undefined {
  return createParentChildSchema.safeParse(input).error?.issues[0]?.message;
}

describe("createParentChildSchema", () => {
  it("accepts a valid link", () => {
    expect(createParentChildSchema.parse(VALID)).toEqual(VALID);
  });

  it("rejects a person linked to themselves", () => {
    expect(firstMessage({ ...VALID, parentId: "c" })).toBe("parentChild.validation.selfLink");
  });

  it("rejects an unknown kind and an empty id", () => {
    expect(firstMessage({ ...VALID, kind: "cousin" })).toBe("parentChild.validation.invalid");
    expect(firstMessage({ ...VALID, childId: " " })).toBe("parentChild.validation.invalid");
  });

  it.each(["id", "ownerId", "deletedAt"])("rejects the internal field %s", (field) => {
    expect(createParentChildSchema.safeParse({ ...VALID, [field]: "x" }).success).toBe(false);
  });
});

describe("toLinkValidationKey", () => {
  it("keeps known keys and falls back to invalid", () => {
    expect(toLinkValidationKey("parentChild.validation.cycle")).toBe(
      "parentChild.validation.cycle",
    );
    expect(toLinkValidationKey("raw Zod text")).toBe("parentChild.validation.invalid");
    expect(toLinkValidationKey(undefined)).toBe("parentChild.validation.invalid");
  });
});
