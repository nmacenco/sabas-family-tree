// src/lib/auth.ts
export type Session = { user: { id: string; role: string } };

// Prototype stub with a stable signature. Real auth must keep getSession()/Session
// unchanged and document the flow in docs/architecture/security-permissions.md.
export async function getSession(): Promise<Session | null> {
  return { user: { id: "00000000-0000-0000-0000-000000000000", role: "member" } };
}
