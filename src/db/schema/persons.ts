// src/db/schema/persons.ts
// Decisions: docs/decisions/2026-12-08-person-name-and-attributes.md,
// 2026-12-08-partial-dates.md, 2026-12-08-access-and-living-persons-privacy.md.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { DATE_PRECISION, datePrecisionCheck, inList } from "./shared";

const NAME_STATUS = ["known", "unknown", "doubtful"] as const;
const SEX = ["female", "male", "unknown"] as const;
const REVIEW_STATUS = ["ok", "needs_review"] as const;

export const persons = pgTable(
  "persons",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    givenName: text("given_name"),
    familyName: text("family_name"),
    nameStatus: text("name_status", { enum: NAME_STATUS })
      .notNull()
      .default("known"),
    sex: text("sex", { enum: SEX }),
    // Only an explicit `false` allows exposing dates and places outside an authenticated session.
    isLiving: boolean("is_living"),
    // false = external spouse without its own branch.
    inTree: boolean("in_tree").notNull().default(true),

    // Dates: YYYY-MM-DD string (no time zone). See the partial-dates ADR.
    birthDate: date("birth_date", { mode: "string" }),
    birthDatePrecision: text("birth_date_precision", { enum: DATE_PRECISION })
      .notNull()
      .default("unknown"),
    birthDateNote: text("birth_date_note"),
    birthPlace: text("birth_place"),
    deathDate: date("death_date", { mode: "string" }),
    deathDatePrecision: text("death_date_precision", { enum: DATE_PRECISION })
      .notNull()
      .default("unknown"),
    deathDateNote: text("death_date_note"),
    deathPlace: text("death_place"),

    reviewStatus: text("review_status", { enum: REVIEW_STATUS })
      .notNull()
      .default("ok"),
    notes: text("notes"),

    // Record authorship, does not define permissions (see the access-and-living-persons-privacy ADR).
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "date" }),
  },
  (t) => [
    index("persons_owner_id_idx").on(t.ownerId),
    check("persons_name_status_valid", inList("name_status", NAME_STATUS)),
    check("persons_sex_valid", sql`sex IS NULL OR ${inList("sex", SEX)}`),
    check("persons_review_status_valid", inList("review_status", REVIEW_STATUS)),
    check(
      "persons_birth_date_precision_valid",
      inList("birth_date_precision", DATE_PRECISION),
    ),
    check(
      "persons_death_date_precision_valid",
      inList("death_date_precision", DATE_PRECISION),
    ),
    check(
      "persons_known_name_has_part",
      sql`name_status <> 'known' OR given_name IS NOT NULL OR family_name IS NOT NULL`,
    ),
    check(
      "persons_birth_date_precision_matches_date",
      datePrecisionCheck("birth_date", "birth_date_precision"),
    ),
    check(
      "persons_death_date_precision_matches_date",
      datePrecisionCheck("death_date", "death_date_precision"),
    ),
  ],
);
