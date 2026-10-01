import {
    DEFAULT_LOCALE,
    type SupportedLocale,
} from '../constants/i18n.constants';

const bootstrapLocaleCodes: readonly string[] = [DEFAULT_LOCALE];

let activeLocaleCodes: readonly string[] = bootstrapLocaleCodes;

export function setSupportedLocaleCodes(codes: string[]): void {
    activeLocaleCodes = codes.length > 0 ? codes : [...bootstrapLocaleCodes];
}

export function getActiveLocaleCodes(): readonly string[] {
    return activeLocaleCodes;
}

export function normalizeLocale(value?: string | null): SupportedLocale | null {
    if (!value) return null;
    const firstTag = value.split(',')[0]?.trim().toLowerCase();
    if (!firstTag) return null;
    const normalized = firstTag.split('-')[0];
    return activeLocaleCodes.includes(normalized) ? normalized : null;
}

export function resolveLocale(
    ...candidates: Array<string | undefined | null>
): SupportedLocale {
    for (const candidate of candidates) {
        const locale = normalizeLocale(candidate);
        if (locale) return locale;
    }
    return DEFAULT_LOCALE;
}

export function assertSupportedLocale(locale: string): SupportedLocale {
    const normalized = normalizeLocale(locale);
    if (!normalized) {
        throw new Error(`Unsupported locale: ${locale}`);
    }
    return normalized;
}
