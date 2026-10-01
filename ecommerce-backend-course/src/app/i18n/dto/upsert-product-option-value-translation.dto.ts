import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpsertProductOptionValueTranslationDto {
    @ApiProperty({ example: 'Black' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    label: string;
}
