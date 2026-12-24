// src/lib/tree/columns.ts
// Columns behind TreePersonRow: the list columns plus the details of the card's panel.
// `notes` is left out on purpose: free text never reaches the tree.
import { getTableName, sql } from "drizzle-orm";
import { persons } from "@/db/schema";
import { personListColumns } from "@/lib/persons/list-columns";

export const treePersonColumns = {
  ...personListColumns,
  birthDateNote: persons.birthDateNote,
  birthPlace: persons.birthPlace,
  deathDateNote: persons.deathDateNote,
  deathPlace: persons.deathPlace,
};

/**
 * Active children of each person, counted in the same query. The outer id is written with its
 * table: in a single-table select Drizzle renders `persons.id` as a bare "id", which is
 * ambiguous with the child's inside the subquery (Postgres 42702).
 */
const outerPersonId = sql`${sql.identifier(getTableName(persons))}.${sql.identifier(persons.id.name)}`;

export const childCount = sql<number>`(
  select count(*) from parent_child pc
  inner join persons c on c.id = pc.child_id
  where pc.parent_id = ${outerPersonId} and pc.deleted_at is null and c.deleted_at is null
)`.mapWith(Number);
