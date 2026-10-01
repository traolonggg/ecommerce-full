import {
  defaultLocale,
  LOCALE_COOKIE,
  normalizeLocaleCode,
  type Locale,
} from "@/i18n/config";

function readLocaleCookie(cookieSource: string): Locale {
  const match = cookieSource
    .split("; ")
    .find((row) => row.startsWith(`${LOCALE_COOKIE}=`));
  const value = match?.split("=")[1]?.trim();
  return normalizeLocaleCode(value);
}

export function getClientLocale(): Locale {
  if (typeof document === "undefined") return defaultLocale;
  return readLocaleCookie(document.cookie);
}

/** Parse Accept-Language / cookie giống backend */
export function normalizeLocaleHeader(value?: string | null): Locale | null {
  if (!value) return null;
  const firstTag = value.split(",")[0]?.trim().toLowerCase();
  if (!firstTag) return null;
  return normalizeLocaleCode(firstTag);
}

export function setClientLocaleCookie(locale: string) {
  const maxAge = 365 * 24 * 60 * 60;
  const normalized = normalizeLocaleCode(locale);
  document.cookie = `${LOCALE_COOKIE}=${normalized}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function intlLocaleFor(locale: Locale): string {
  const normalized = normalizeLocaleCode(locale);
  if (normalized === defaultLocale) {
    return "vi-VN";
  }

  const candidates = [normalized, `${normalized}-${normalized.toUpperCase()}`];
  for (const candidate of candidates) {
    if (Intl.NumberFormat.supportedLocalesOf([candidate]).length > 0) {
      return candidate;
    }
  }

  return "vi-VN";
}

export function formatMoney(
  amount: number,
  locale: Locale,
  currency = "VND",
): string {
  return new Intl.NumberFormat(intlLocaleFor(locale), {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(
  value: Date | string,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(intlLocaleFor(locale), options);
}

export function formatDateTime(
  value: Date | string,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(intlLocaleFor(locale), options);
}
