import { existsSync } from 'fs';
import { join } from 'path';
import {
    AcceptLanguageResolver,
    CookieResolver,
    I18nOptions,
    QueryResolver,
} from 'nestjs-i18n';
import {
    DEFAULT_LOCALE,
    LOCALE_COOKIE,
} from '../shared/constants/i18n.constants';

/** nest-cli copy assets → dist/i18n (không phải dist/src/i18n) */
function resolveI18nTranslationsPath(): string {
    const candidates = [
        join(__dirname, '../../i18n'),
        join(__dirname, '../i18n'),
        join(process.cwd(), 'dist', 'i18n'),
        join(process.cwd(), 'src', 'i18n'),
    ];
    for (const candidate of candidates) {
        if (existsSync(candidate)) {
            return candidate;
        }
    }
    return join(__dirname, '../../i18n');
}

export const nestI18nConfig: I18nOptions = {
    fallbackLanguage: DEFAULT_LOCALE,
    loaderOptions: {
        path: resolveI18nTranslationsPath(),
        watch: process.env.NODE_ENV !== 'production',
    },
    resolvers: [
        { use: QueryResolver, options: ['locale'] },
        AcceptLanguageResolver,
        new CookieResolver([LOCALE_COOKIE]),
    ],
};
