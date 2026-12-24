// src/lib/tree-lock.ts
// Serializes the writes that can break tree rules spanning several rows. Row locks are not
// enough: two links between disjoint pairs can close a cycle together
// (docs/decisions/2026-12-20-tree-write-lock-and-birth-order.md).
import { sql } from "drizzle-orm";
import type { db } from "@/db/client";

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Arbitrary but fixed: every tree write must use the same key. */
const TREE_WRITE_LOCK_KEY = 20261220;

/**
 * Takes the tree lock until the transaction ends (safe with the transaction pooler). Call it
 * before any row lock so that all tree writes lock in the same order.
 */
export async function lockTreeWrites(tx: Transaction): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(${TREE_WRITE_LOCK_KEY}::bigint)`);
}
