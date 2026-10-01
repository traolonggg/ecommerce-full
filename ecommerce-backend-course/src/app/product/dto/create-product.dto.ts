import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    ArrayNotEmpty,
    IsBoolean,
    IsArray,
    IsInt,
    IsNotEmpty,
    IsNumber,
    IsObject,
    IsOptional,
    IsPositive,
    IsString,
    MaxLength,
    ValidateNested,
} from 'class-validator';

class CreateProductOptionValueDto {
    @ApiProperty({ example: 'black' })
    @IsString()
    @IsNotEmpty()
    value: string;

    @ApiProperty({ example: 'Đen' })
    @IsString()
    @IsNotEmpty()
    label: string;

    @ApiPropertyOptional({ example: 0 })
    @IsNumber()
    @IsOptional()
    priceModifier?: number;

    @ApiPropertyOptional({ example: 0 })
    @IsInt()
    @IsOptional()
    displayOrder?: number;

    @ApiPropertyOptional({ example: { hex: '#111111' } })
    @IsObject()
    @IsOptional()
    metadata?: Record<string, unknown>;
}

class CreateProductOptionDto {
    @ApiProperty({ example: 'Màu sắc' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiPropertyOptional({ example: 'color' })
    @IsString()
    @IsOptional()
    type?: string;

    @ApiPropertyOptional({ example: 0 })
    @IsInt()
    @IsOptional()
    displayOrder?: number;

    @ApiProperty({ type: [CreateProductOptionValueDto] })
    @IsArray()
    @ArrayNotEmpty()
    @ValidateNested({ each: true })
    @Type(() => CreateProductOptionValueDto)
    values: CreateProductOptionValueDto[];
}

class CreateProductVariantDto {
    @ApiProperty({ example: 'SKU-001-BLACK-128' })
    @IsString()
    @IsNotEmpty()
    sku: string;

    @ApiPropertyOptional({ example: 'iphone-15-black-128gb' })
    @IsString()
    @IsOptional()
    slug?: string;

    @ApiPropertyOptional({ example: 26990000 })
    @IsNumber()
    @IsOptional()
    price?: number;

    @ApiPropertyOptional({ example: 28990000 })
    @IsNumber()
    @IsOptional()
    compareAtPrice?: number;

    @ApiPropertyOptional({ example: 30 })
    @IsInt()
    @IsOptional()
    stockQuantity?: number;

    @ApiPropertyOptional({ example: 100 })
    @IsNumber()
    @IsOptional()
    weight?: number;

    @ApiPropertyOptional({ example: 'https://cdn.example.com/variant.jpg' })
    @IsString()
    @IsOptional()
    imageUrl?: string;

    @ApiPropertyOptional({ example: true })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @ApiProperty({
        example: ['black', '128gb'],
        description:
            'Danh sách value kỹ thuật tương ứng option.value của từng biến thể',
    })
    @IsArray()
    @ArrayNotEmpty()
    @IsString({ each: true })
    optionValues: string[];
}

export class CreateProductAttributeDto {
    @ApiProperty({ example: 'Chip' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    key: string;

    @ApiProperty({ example: 'A18 Pro' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(10000)
    value: string;

    @ApiPropertyOptional({ example: 'Cấu hình' })
    @IsString()
    @IsOptional()
    @MaxLength(255)
    group?: string;

    @ApiPropertyOptional({ example: 0 })
    @IsInt()
    @IsOptional()
    displayOrder?: number;

    @ApiPropertyOptional({ example: false })
    @IsBoolean()
    @IsOptional()
    isFilterable?: boolean;
}

export class CreateProductDto {
    @ApiProperty({ example: 1 })
    @IsInt()
    @IsPositive()
    categoryId: number;

    @ApiProperty({ example: 'iPhone 15' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    name: string;

    @ApiProperty({ example: 'iphone-15' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    slug: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    shortDescription?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ example: 25990000 })
    @IsNumber()
    price: number;

    @ApiPropertyOptional()
    @IsNumber()
    @IsOptional()
    compareAtPrice?: number;

    @ApiPropertyOptional({ example: 100 })
    @IsInt()
    @IsOptional()
    stockQuantity?: number;

    @ApiProperty({ example: 'SKU-001' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    sku: string;

    @ApiPropertyOptional({ default: true })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @ApiPropertyOptional({ default: false })
    @IsBoolean()
    @IsOptional()
    isFeatured?: boolean;

    @ApiPropertyOptional({ default: false })
    @IsBoolean()
    @IsOptional()
    hasVariants?: boolean;

    @ApiPropertyOptional({ example: 450 })
    @IsNumber()
    @IsOptional()
    weight?: number;

    @ApiPropertyOptional({ type: [CreateProductOptionDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateProductOptionDto)
    @IsOptional()
    options?: CreateProductOptionDto[];

    @ApiPropertyOptional({ type: [CreateProductVariantDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateProductVariantDto)
    @IsOptional()
    variants?: CreateProductVariantDto[];

    @ApiPropertyOptional({ type: [CreateProductAttributeDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateProductAttributeDto)
    @IsOptional()
    attributes?: CreateProductAttributeDto[];
}
