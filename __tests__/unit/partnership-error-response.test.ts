import { describe, expect, it } from "vitest";
import { PartnershipDuplicateError, PartnershipRuleError } from "@/lib/partnerships/errors";
import { partnershipErrorResponse } from "@/lib/partnerships/to-api-response";
import { PersonNotFoundError } from "@/lib/persons/errors";

describe("partnershipErrorResponse", () => {
  it("maps PartnershipDuplicateError to DUPLICATE/409", async () => {
    const res = partnershipErrorResponse(new PartnershipDuplicateError());
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("DUPLICATE");
  });

  it("maps PartnershipRuleError to VALIDATION_ERROR/400 with its issue", async () => {
    const issue = { path: ["startDate"], message: "partnerships.validation.beforeBirth" };
    const res = partnershipErrorResponse(new PartnershipRuleError(issue));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatchObject({ code: "VALIDATION_ERROR", issues: [issue] });
  });

  it("maps a missing person to NOT_FOUND/404", async () => {
    const res = partnershipErrorResponse(new PersonNotFoundError("p1"));
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
  });

  it("maps a unique violation of the active pair to DUPLICATE/409", async () => {
    const err = new Error("insert failed", { cause: { code: "23505" } });
    const res = partnershipErrorResponse(err);
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("DUPLICATE");
  });

  it("maps anything else to DB_ERROR/500 without leaking details", async () => {
    const res = partnershipErrorResponse(new Error("secret host"));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("secret");
  });
});
