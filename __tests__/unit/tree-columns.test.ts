import { QueryBuilder } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { persons } from "@/db/schema";
import { childCount, treePersonColumns } from "@/lib/tree/columns";

describe("childCount", () => {
  it("qualifies the outer person id, even in a single-table select", () => {
    // Drizzle drops the table name in single-table selects; inside the subquery a bare "id"
    // is ambiguous with the child's (Postgres 42702).
    const { sql } = new QueryBuilder()
      .select({ ...treePersonColumns, childCount })
      .from(persons)
      .toSQL();
    expect(sql).toContain('pc.parent_id = "persons"."id"');
  });
});
