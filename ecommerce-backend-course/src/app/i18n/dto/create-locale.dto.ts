import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsBoolean,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
    Min,
} from 'class-validator';

export class CreateLocaleDto {
    @ApiProperty({ example: 'en' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(10)
    @Matches(/^[a-z]{2,10}$/)
    code: string;

    @ApiProperty({ example: 'English' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string;

    @ApiPropertyOptional({ example: 'English' })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    nativeName?: string;

    @ApiPropertyOptional({ default: false })
    @IsOptional()
    @IsBoolean()
    isDefault?: boolean;

    @ApiPropertyOptional({ default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;

    @ApiPropertyOptional({ example: 1, default: 0 })
    @IsOptional()
    @IsInt()
    @Min(0)
    displayOrder?: number;
}
