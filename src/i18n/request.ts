// src/i18n/request.ts
import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const raw = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;

  const defaultMessages = (await import(`../../messages/${DEFAULT_LOCALE}.json`)).default;
  const localeMessages =
    locale === DEFAULT_LOCALE
      ? defaultMessages
      : (await import(`../../messages/${locale}.json`)).default;

  return {
    locale,
    // Missing keys in `locale` fall back to the default locale's messages.
    messages: { ...defaultMessages, ...localeMessages },
  };
});
