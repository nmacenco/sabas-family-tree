import { describe, expect, it } from "vitest";
import {
  PersonHasRelationshipsError,
  PersonNotFoundError,
  PersonValidationError,
} from "@/lib/persons/errors";
import { personErrorResponse } from "@/lib/persons/to-api-response";

describe("personErrorResponse", () => {
  it("maps PersonNotFoundError to NOT_FOUND/404", async () => {
    const res = personErrorResponse(new PersonNotFoundError("p1"));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "Person not found" },
    });
  });

  it("maps PersonValidationError to VALIDATION_ERROR/400 with its issues", async () => {
    const issues = [{ path: ["deathDate"], message: "persons.validation.deathBeforeBirth" }];
    const res = personErrorResponse(new PersonValidationError(issues));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "VALIDATION_ERROR", message: "Invalid input", issues },
    });
  });

  it("maps PersonHasRelationshipsError to HAS_RELATIONSHIPS/409", async () => {
    const res = personErrorResponse(new PersonHasRelationshipsError("p1"));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "HAS_RELATIONSHIPS", message: "Person has active relationships" },
    });
  });

  it("falls back to the DB error mapper without leaking details", async () => {
    const res = personErrorResponse(new Error("connection refused at 10.0.0.1"));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.code).toBe("DB_ERROR");
    expect(JSON.stringify(body)).not.toContain("10.0.0.1");
  });
});
