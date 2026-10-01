type RowWithLocale = {
    localeId: number;
    locale?: { code?: string };
};

/** Giữ field `locale` (mã) trong API để tương thích frontend. */
export function mapTranslationWithLocaleCode<T extends RowWithLocale>(
    row: T,
    getCodeById: (localeId: number) => string,
): T & { locale: string } {
    const code = row.locale?.code ?? getCodeById(row.localeId);
    return { ...row, locale: code };
}

export function mapTranslationsWithLocaleCode<T extends RowWithLocale>(
    rows: T[],
    getCodeById: (localeId: number) => string,
): Array<T & { locale: string }> {
    return rows.map((row) => mapTranslationWithLocaleCode(row, getCodeById));
}
