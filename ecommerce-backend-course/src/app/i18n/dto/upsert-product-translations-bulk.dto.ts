import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    ArrayMinSize,
    IsArray,
    IsNotEmpty,
    IsString,
    ValidateNested,
} from 'class-validator';
import { UpsertProductTranslationDto } from './upsert-product-translation.dto';

export class ProductTranslationBulkItemDto extends UpsertProductTranslationDto {
    @ApiProperty({
        example: 'en',
        description: 'Mã locale (bảng locales), ví dụ en, ja, ko',
    })
    @IsString()
    @IsNotEmpty()
    locale: string;
}

export class UpsertProductTranslationsBulkDto {
    @ApiProperty({ type: [ProductTranslationBulkItemDto] })
    @IsArray()
    @ArrayMinSize(1)
    @ValidateNested({ each: true })
    @Type(() => ProductTranslationBulkItemDto)
    items: ProductTranslationBulkItemDto[];
}
