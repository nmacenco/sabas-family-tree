import { DrizzleQueryError } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { mapDbError } from "@/lib/db-error";

describe("mapDbError", () => {
  it("maps a Postgres unique violation (23505) to DUPLICATE/409", async () => {
    const res = mapDbError({ code: "23505" });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "DUPLICATE", message: "Resource already exists" },
    });
  });

  it("maps a unique violation wrapped by Drizzle to DUPLICATE/409", async () => {
    const cause = Object.assign(new Error("duplicate key"), { code: "23505" });
    const res = mapDbError(new DrizzleQueryError("insert into persons", [], cause));
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("DUPLICATE");
  });

  it("maps any other coded database error to DB_ERROR/500 without leaking details", async () => {
    const res = mapDbError({ code: "23503", detail: "secret table name" });
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.code).toBe("DB_ERROR");
    expect(JSON.stringify(body)).not.toContain("secret");
  });

  it("maps an object without a code to DB_ERROR/500", async () => {
    const res = mapDbError({ message: "boom" });
    expect(res.status).toBe(500);
    expect((await res.json()).error.code).toBe("DB_ERROR");
  });

  it("maps null, primitives and errors to DB_ERROR/500", async () => {
    for (const err of [null, undefined, "error", 42]) {
      const res = mapDbError(err);
      expect(res.status).toBe(500);
      expect((await res.json()).error.code).toBe("DB_ERROR");
    }
  });
});
