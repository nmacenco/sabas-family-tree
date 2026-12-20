// scripts/seed.ts
// Idempotent development seed: the stub user of getSession() plus invented persons.
// Never put real family data here (see docs/features/persons.md > Riesgos).
import "dotenv/config";
import { count, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { persons, users } from "../src/db/schema";
import { DEV_USER_ID } from "../src/lib/auth";

const url = process.env.SUPABASE_DB_URL;
if (!url) throw new Error("SUPABASE_DB_URL is not set");

const sql = postgres(url, { max: 1 });
const db = drizzle(sql);

type SeedPerson = Omit<typeof persons.$inferInsert, "ownerId">;

// Invented people covering every date precision, name status and an external spouse.
const SEED_PERSONS: SeedPerson[] = [
  {
    givenName: "Aurelia",
    familyName: "Montiel Prado",
    sex: "female",
    isLiving: false,
    birthDate: "1921-04-03",
    birthDatePrecision: "exact",
    birthPlace: "Villanueva del Sauce",
    deathDate: "1999-01-01",
    deathDatePrecision: "year",
  },
  {
    givenName: "Teodoro",
    familyName: "Montiel Prado",
    sex: "male",
    isLiving: false,
    birthDate: "1918-01-01",
    birthDatePrecision: "approx",
    birthDateNote: "hacia 1918, según la familia",
  },
  {
    givenName: "Clemente",
    familyName: "Ibarzo",
    nameStatus: "doubtful",
    sex: "male",
    reviewStatus: "needs_review",
    notes: "El apellido aparece escrito de dos formas.",
  },
  { nameStatus: "unknown", sex: "female", notes: "Madre de Teodoro; nombre no recordado." },
  {
    givenName: "Rosalía",
    familyName: "Quintanar",
    sex: "female",
    isLiving: true,
    birthDate: "1952-11-20",
    birthDatePrecision: "exact",
  },
  { givenName: "Elio", familyName: "Montiel Quintanar", sex: "male", isLiving: true },
  { givenName: "Nerea", familyName: "Montiel Quintanar", sex: "female", isLiving: true },
  { givenName: "Bruno", familyName: "Salcedo Ruiz", sex: "male", inTree: false },
];

async function main() {
  await db
    .insert(users)
    .values({ id: DEV_USER_ID, email: "dev@example.invalid", role: "member" })
    .onConflictDoNothing();

  const [existing] = await db
    .select({ total: count() })
    .from(persons)
    .where(eq(persons.ownerId, DEV_USER_ID));
  if ((existing?.total ?? 0) > 0) {
    console.log("seed skipped: the dev user already has persons");
  } else {
    await db.insert(persons).values(SEED_PERSONS.map((p) => ({ ...p, ownerId: DEV_USER_ID })));
    console.log(`seed applied: ${SEED_PERSONS.length} persons`);
  }
  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
