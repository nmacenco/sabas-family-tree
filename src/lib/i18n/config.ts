// src/lib/i18n/config.ts
export const LOCALES = ["es"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "es";

// The locale is chosen by cookie, not by URL segment.
export const LOCALE_COOKIE = "ARBOL_LOCALE";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}
