// src/lib/persons/display-name.ts
// The visible name is derived, never stored (docs/features/persons.md > Reglas de negocio).
import type { NameStatus } from "@/db/schema/enums";

export type PersonNameParts = {
  givenName: string | null;
  familyName: string | null;
  nameStatus: NameStatus;
};

/** `name` is null when the UI must show the "unknown name" label. */
export type DisplayName = { name: string | null; isDoubtful: boolean };

export function getDisplayName({
  givenName,
  familyName,
  nameStatus,
}: PersonNameParts): DisplayName {
  const isDoubtful = nameStatus === "doubtful";
  if (nameStatus === "unknown") return { name: null, isDoubtful };
  const parts = [givenName, familyName].map((part) => part?.trim()).filter(Boolean);
  return { name: parts.length > 0 ? parts.join(" ") : null, isDoubtful };
}
