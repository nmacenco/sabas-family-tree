// __tests__/helpers/sql.ts
// Renders a Drizzle SQL condition captured by the db mock, to assert on filters.
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";

const dialect = new PgDialect();

export function renderSql(condition: unknown): string {
  return dialect.sqlToQuery(condition as SQL).sql;
}
