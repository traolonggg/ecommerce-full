import { IsOptional } from 'class-validator';
import { IsActiveLocale } from '../validators/is-active-locale.validator';

export class LocaleQueryDto {
    @IsOptional()
    @IsActiveLocale()
    locale?: string;
}
