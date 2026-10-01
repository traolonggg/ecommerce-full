import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpsertProductAttributeTranslationDto {
    @ApiProperty({ example: 'Chip' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    key: string;

    @ApiProperty({ example: 'A16 Bionic' })
    @IsString()
    @IsNotEmpty()
    value: string;

    @ApiPropertyOptional({ example: 'Specifications' })
    @IsOptional()
    @IsString()
    @MaxLength(255)
    group?: string;
}
