import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsBoolean, IsOptional } from 'class-validator';

export class CreateProductImageDto {
    @ApiProperty({ example: 1 })
    @IsNumber()
    productId: number;

    @ApiPropertyOptional({ example: 10 })
    @IsOptional()
    @IsNumber()
    variantId?: number;

    @ApiProperty({
        example: 'product-1/product-1234567890.jpg',
        description:
            'Path ảnh trong storage (không gồm domain). Domain được cấu hình qua SUPABASE_STORAGE_PUBLIC_URL',
    })
    @IsString()
    imageUrl: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    altText?: string;

    @ApiPropertyOptional({ example: 0 })
    @IsOptional()
    @IsNumber()
    displayOrder?: number;

    @ApiPropertyOptional({ default: false })
    @IsOptional()
    @IsBoolean()
    isPrimary?: boolean;
}
