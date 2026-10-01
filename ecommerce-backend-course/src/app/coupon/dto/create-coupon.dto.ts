import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsBoolean,
    IsDateString,
    IsEnum,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
    ValidateIf,
} from 'class-validator';
import { DiscountType } from '../../../shared/types/enums';

export class CreateCouponDto {
    @ApiProperty({ example: 'SALE10' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(64)
    code: string;

    @ApiPropertyOptional({ example: 'Giảm 10% cho đơn từ 500k' })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ enum: DiscountType, example: DiscountType.PERCENTAGE })
    @IsEnum(DiscountType)
    discountType: DiscountType;

    @ApiProperty({ example: 10 })
    @IsNumber()
    @Min(0)
    discountValue: number;

    @ApiPropertyOptional({ example: 0, default: 0 })
    @IsOptional()
    @IsNumber()
    @Min(0)
    minOrderAmount?: number;

    @ApiPropertyOptional({ example: 50000, nullable: true })
    @IsOptional()
    @ValidateIf((_, v) => v !== null && v !== undefined)
    @IsNumber()
    @Min(0)
    maxDiscountAmount?: number | null;

    @ApiPropertyOptional({ example: 1000, nullable: true })
    @IsOptional()
    @ValidateIf((_, v) => v !== null && v !== undefined)
    @IsNumber()
    @Min(1)
    @Max(1_000_000_000)
    usageLimit?: number | null;

    @ApiPropertyOptional({ example: 1, nullable: true })
    @IsOptional()
    @ValidateIf((_, v) => v !== null && v !== undefined)
    @IsNumber()
    @Min(1)
    @Max(1_000_000)
    usageLimitPerUser?: number | null;

    @ApiProperty({ example: '2025-01-01T00:00:00.000Z' })
    @IsDateString()
    validFrom: string;

    @ApiProperty({ example: '2025-12-31T23:59:59.000Z' })
    @IsDateString()
    validUntil: string;

    @ApiPropertyOptional({ default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
