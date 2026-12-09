// src/lib/cn.ts
// Compone clases de Tailwind: descarta valores falsy, une con un espacio y normaliza
// espacios repetidos. Sin dependencias; no resuelve conflictos entre utilidades.
export type ClassValue = string | false | null | undefined;

export function cn(...inputs: ClassValue[]): string {
  return inputs
    .filter((input): input is string => typeof input === "string")
    .join(" ")
    .split(/\s+/)
    .filter((token) => token.length > 0)
    .join(" ");
}
