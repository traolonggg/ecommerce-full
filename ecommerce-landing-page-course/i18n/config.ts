/** Đồng bộ với ecommerce-backend/src/constants/i18n.constants.ts */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const locales = ["vi", "en", "ja", "ko"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "vi";

export const translationLocales = ["en", "ja", "ko"] as const;
export type TranslationLocale = (typeof translationLocales)[number];

export const localeLabels: Record<Locale, string> = {
  vi: "Tiếng Việt",
  en: "English",
  ja: "日本語",
  ko: "한국어",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function isTranslationLocale(
  value: string,
): value is TranslationLocale {
  return (translationLocales as readonly string[]).includes(value);
}
