import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { LOCALE_COOKIE } from '../../shared/constants/i18n.constants';
import { resolveLocale } from '../../shared/utils/locale.util';

export const LocaleParam = createParamDecorator(
    (_data: unknown, ctx: ExecutionContext) => {
        const req = ctx.switchToHttp().getRequest<Request>();
        const queryLocale =
            typeof req.query?.locale === 'string'
                ? req.query.locale
                : undefined;
        const headerLocale = req.headers['accept-language'];
        const cookieLocale = req.cookies?.[LOCALE_COOKIE] as string | undefined;

        return resolveLocale(
            queryLocale,
            typeof headerLocale === 'string' ? headerLocale : undefined,
            cookieLocale,
        );
    },
);
