import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsEnum,
    IsNumber,
    IsOptional,
    IsPositive,
    IsString,
} from 'class-validator';
import { PaymentMethod } from '../../payment/entities/payment.entity';

export class CreatePaymentDto {
    @ApiProperty({ example: 1 })
    @IsNumber()
    @IsPositive()
    orderId: number;

    @ApiProperty({
        enum: PaymentMethod,
        example: PaymentMethod.COD,
        description: 'Phương thức thanh toán',
    })
    @IsEnum(PaymentMethod)
    paymentMethod: PaymentMethod;

    @ApiPropertyOptional({ example: 100000 })
    @IsNumber()
    @IsPositive()
    @IsOptional()
    amount?: number;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    note?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    customerName?: string;

    @ApiPropertyOptional()
    @IsString()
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
}
