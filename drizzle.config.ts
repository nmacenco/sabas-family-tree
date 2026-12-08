// drizzle.config.ts
import { defineConfig } from "drizzle-kit";
import "dotenv/config";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  migrations: {
    // Unix-epoch prefix: avoids name collisions when branches run in parallel.
    prefix: "unix",
  },
  dbCredentials: {
    // Session pooler (5432): drizzle-kit needs the migrator advisory lock.
    url: process.env.SUPABASE_DB_URL!,
  },
});
