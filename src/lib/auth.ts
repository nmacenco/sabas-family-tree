export type Session = { user: { id: string; role: string } };

// Fixed development user of the stub. scripts/seed.ts inserts it so `owner_id` FKs resolve.
export const DEV_USER_ID = "00000000-0000-0000-0000-000000000000";

// Prototype stub with a stable signature. Real auth must keep getSession()/Session
// unchanged and document the flow in docs/architecture/security-permissions.md.
export async function getSession(): Promise<Session | null> {
  return { user: { id: DEV_USER_ID, role: "member" } };
}
