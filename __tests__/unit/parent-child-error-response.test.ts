import { describe, expect, it } from "vitest";
import {
  ParentChildDuplicateError,
  ParentChildNotFoundError,
  ParentChildRuleError,
} from "@/lib/parent-child/errors";
import { parentChildErrorResponse } from "@/lib/parent-child/to-api-response";
import { PersonNotFoundError } from "@/lib/persons/errors";

describe("parentChildErrorResponse", () => {
  it("maps ParentChildDuplicateError to DUPLICATE/409", async () => {
    const res = parentChildErrorResponse(new ParentChildDuplicateError());
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("DUPLICATE");
  });

  it("maps ParentChildRuleError to VALIDATION_ERROR/400 with its key", async () => {
    const res = parentChildErrorResponse(new ParentChildRuleError("parentChild.validation.cycle"));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatchObject({
      code: "VALIDATION_ERROR",
      issues: [{ path: ["parentId"], message: "parentChild.validation.cycle" }],
    });
  });

  it("maps a missing link to NOT_FOUND/404", async () => {
    const res = parentChildErrorResponse(new ParentChildNotFoundError("link-1"));
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
  });

  it("maps a missing person to NOT_FOUND/404", async () => {
    const res = parentChildErrorResponse(new PersonNotFoundError("p1"));
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
  });

  it("maps anything else to DB_ERROR/500 without leaking details", async () => {
    const res = parentChildErrorResponse(new Error("secret host"));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("secret");
  });
});
