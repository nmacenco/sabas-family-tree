// src/lib/tree/expansion.ts
// Which persons show their descendants. Pure helpers for the canvas state.

export function isExpanded(expandedIds: readonly string[], personId: string): boolean {
  return expandedIds.includes(personId);
}

/** Adds or removes `personId`, keeping the order in which persons were expanded. */
export function toggleExpanded(expandedIds: readonly string[], personId: string): string[] {
  return isExpanded(expandedIds, personId)
    ? expandedIds.filter((id) => id !== personId)
    : [...expandedIds, personId];
}
