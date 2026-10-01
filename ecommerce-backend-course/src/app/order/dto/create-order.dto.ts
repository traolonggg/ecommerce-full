import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsString,
    IsEmail,
    IsOptional,
    IsNumber,
    IsArray,
    ValidateNested,
    Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateOrderItemDto {
    @ApiProperty({ example: 1 })
    @IsNumber()
    @Min(1)
    productId: number;

    @ApiProperty({ example: 2 })
    @IsNumber()
    @Min(1)
    quantity: number;
}

export class CreateOrderDto {
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    customerName?: string;

    @ApiPropertyOptional({ example: 'khach@example.com' })
    @IsEmail()
    @IsOptional()
    customerEmail?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    customerPhone?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    shippingAddress?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    billingAddress?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    customerNote?: string;

    @ApiPropertyOptional()
    @IsNumber()
    @IsOptional()
    couponId?: number;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    couponCode?: string;

    @ApiPropertyOptional({
        type: () => CreateOrderItemDto,
        isArray: true,
        description: 'Danh sách sản phẩm trong đơn (tùy chọn)',
    })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateOrderItemDto)
    @IsOptional()
    items?: CreateOrderItemDto[];
}
