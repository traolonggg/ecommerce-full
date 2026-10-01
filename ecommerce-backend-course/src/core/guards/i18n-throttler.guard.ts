import { ExecutionContext, Injectable } from '@nestjs/common';
import {
    ThrottlerGuard,
    ThrottlerLimitDetail,
    ThrottlerException,
} from '@nestjs/throttler';
import { I18nContext } from 'nestjs-i18n';

@Injectable()
export class I18nThrottlerGuard extends ThrottlerGuard {
    protected async throwThrottlingException(
        context: ExecutionContext,
        throttlerLimitDetail: ThrottlerLimitDetail,
    ): Promise<void> {
        void throttlerLimitDetail;
        const i18n = I18nContext.current(context);
        const message = i18n
            ? i18n.translate('errors.common.tooManyRequests')
            : 'Too many requests. Please slow down and try again later.';
        throw new ThrottlerException(message);
    }
}
