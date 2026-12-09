// src/lib/cn.ts
// Composes Tailwind classes: drops falsy values, joins with a single space and collapses
// repeated whitespace. Dependency-free; does not resolve conflicts between utilities.
export type ClassValue = string | false | null | undefined;

export function cn(...inputs: ClassValue[]): string {
  return inputs
    .filter((input): input is string => typeof input === "string")
    .join(" ")
    .split(/\s+/)
    .filter((token) => token.length > 0)
    .join(" ");
}
