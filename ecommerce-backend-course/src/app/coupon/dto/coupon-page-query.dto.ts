import {
    IsBoolean,
    IsNumber,
    IsOptional,
    IsString,
    Max,
    Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { LocaleQueryDto } from '../../../shared/dto/locale-query.dto';

const toNumber = ({ value }: { value: unknown }) => {
    const num = Number(value);
    return Number.isNaN(num) ? undefined : num;
};

const toBool = ({ value }: { value: unknown }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return undefined;
};

export class CouponPageQueryDto extends LocaleQueryDto {
    @IsOptional()
    @Transform(toNumber)
    @IsNumber()
    @Min(1)
    @Max(200)
    pageNumber?: number = 1;

    @IsOptional()
    @Transform(toNumber)
    @IsNumber()
    @Min(1)
    @Max(100)
    pageSize?: number = 10;

    @IsOptional()
    @IsString()
    code?: string;

    @IsOptional()
    @Transform(toBool)
    @IsBoolean()
    isActive?: boolean;
}
