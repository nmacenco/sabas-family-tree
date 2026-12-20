// src/db/schema/parent-child.ts
// Decisions: docs/decisions/2026-12-08-kinship-and-partnership-model.md,
// 2026-12-08-tree-integrity-validation.md, 2026-12-20-tree-write-lock-and-birth-order.md.
import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { persons } from "./persons";
import { users } from "./users";
import { PARENT_CHILD_KIND } from "./enums";
import { inList } from "./shared";

export const parentChild = pgTable(
  "parent_child",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    childId: text("child_id")
      .notNull()
      .references(() => persons.id, { onDelete: "restrict" }),
    parentId: text("parent_id")
      .notNull()
      .references(() => persons.id, { onDelete: "restrict" }),
    kind: text("kind", { enum: PARENT_CHILD_KIND }).notNull(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "date" }),
  },
  (t) => [
    // Partial unique index: a soft-deleted link does not block recreating it.
    // Its prefix covers child_id lookups that filter `deleted_at IS NULL`;
    // other child_id queries need their own index.
    uniqueIndex("parent_child_child_parent_active_unique")
      .on(t.childId, t.parentId)
      .where(sql`deleted_at IS NULL`),
    index("parent_child_parent_id_idx").on(t.parentId),
    index("parent_child_owner_id_idx").on(t.ownerId),
    check("parent_child_no_self_link", sql`child_id <> parent_id`),
    check("parent_child_kind_valid", inList("kind", PARENT_CHILD_KIND)),
  ],
);
