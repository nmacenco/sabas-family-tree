// src/db/schema/partnerships.ts
// Decisions: docs/decisions/2026-12-08-kinship-and-partnership-model.md,
// 2026-12-08-partial-dates.md, 2026-12-24-partnership-pair-and-end.md.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { persons } from "./persons";
import { users } from "./users";
import { DATE_PRECISION } from "./enums";
import { datePrecisionCheck, inList } from "./shared";

export const partnerships = pgTable(
  "partnerships",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    personAId: text("person_a_id")
      .notNull()
      .references(() => persons.id, { onDelete: "restrict" }),
    personBId: text("person_b_id")
      .notNull()
      .references(() => persons.id, { onDelete: "restrict" }),

    startDate: date("start_date", { mode: "string" }),
    startDatePrecision: text("start_date_precision", { enum: DATE_PRECISION })
      .notNull()
      .default("unknown"),
    startDateNote: text("start_date_note"),
    // false = "not known to have ended", not "still together" (also for widowhood).
    hasEnded: boolean("has_ended").notNull().default(false),
    endDate: date("end_date", { mode: "string" }),
    endDatePrecision: text("end_date_precision", { enum: DATE_PRECISION })
      .notNull()
      .default("unknown"),
    endDateNote: text("end_date_note"),

    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "date" }),
  },
  (t) => [
    // Also covers person_a_id lookups over active rows.
    uniqueIndex("partnerships_active_pair_unique")
      .on(t.personAId, t.personBId)
      .where(sql`deleted_at IS NULL`),
    index("partnerships_person_a_id_idx").on(t.personAId),
    index("partnerships_person_b_id_idx").on(t.personBId),
    index("partnerships_owner_id_idx").on(t.ownerId),
    check("partnerships_no_self_partner", sql`person_a_id <> person_b_id`),
    // Smaller id first. COLLATE "C" compares by code point, like JavaScript's `<` on strings.
    check("partnerships_canonical_order", sql`person_a_id COLLATE "C" < person_b_id COLLATE "C"`),
    check(
      "partnerships_end_requires_ended",
      sql`has_ended OR (end_date IS NULL AND end_date_note IS NULL)`,
    ),
    check(
      "partnerships_start_date_precision_valid",
      inList("start_date_precision", DATE_PRECISION),
    ),
    check("partnerships_end_date_precision_valid", inList("end_date_precision", DATE_PRECISION)),
    check(
      "partnerships_start_date_precision_matches_date",
      datePrecisionCheck("start_date", "start_date_precision"),
    ),
    check(
      "partnerships_end_date_precision_matches_date",
      datePrecisionCheck("end_date", "end_date_precision"),
    ),
  ],
);
