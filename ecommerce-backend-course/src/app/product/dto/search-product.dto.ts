import {
    IsOptional,
    IsString,
    IsNumber,
    IsBoolean,
    IsEnum,
    Min,
    Max,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { LocaleQueryDto } from '../../../shared/dto/locale-query.dto';

export enum SortBy {
    RELEVANCE = 'relevance',
    PRICE_ASC = 'price_asc',
    PRICE_DESC = 'price_desc',
    RATING_DESC = 'rating_desc',
    NAME_ASC = 'name_asc',
    NAME_DESC = 'name_desc',
    CREATED_DESC = 'created_desc',
}

export class SearchProductDto extends LocaleQueryDto {
    @IsOptional()
    @IsString()
    query?: string;

    @IsOptional()
    @IsNumber({}, { message: 'page must be a number' })
    @Min(1)
    page?: number = 1;

    @IsOptional()
    @IsNumber({}, { message: 'limit must be a number' })
    @Min(1)
    @Max(100)
    limit?: number = 20;

    @IsOptional()
    @IsNumber({}, { message: 'categoryId must be a number' })
    categoryId?: number;

    @IsOptional()
    @IsNumber({}, { message: 'minPrice must be a number' })
    @Min(0)
    minPrice?: number;

    @IsOptional()
    @IsNumber({}, { message: 'maxPrice must be a number' })
    @Min(0)
    maxPrice?: number;

    @IsOptional()
    @Transform(({ value }) => value === 'true')
    @IsBoolean()
    isActive?: boolean = true;

    @IsOptional()
    @IsEnum(SortBy)
    sortBy?: SortBy = SortBy.RELEVANCE;
}

export class SuggestProductDto extends LocaleQueryDto {
    @IsString()
    query: string;

    @IsOptional()
    @IsNumber({}, { message: 'size must be a number' })
    @Min(1)
    @Max(10)
    size?: number = 5;
}
