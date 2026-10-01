import { PartialType } from '@nestjs/mapped-types';
import { CreateOrderDto } from './create-order.dto';
import { IsString, IsOptional, IsNumber, IsEnum, Min } from 'class-validator';
import { OrderStatus, PaymentStatus } from '../../../shared/types/enums';

export class UpdateOrderDto extends PartialType(CreateOrderDto) {
    @IsNumber()
    @IsOptional()
    @Min(0)
    subtotal?: number;

    @IsNumber()
    @IsOptional()
    @Min(0)
    discountAmount?: number;

    @IsNumber()
    @IsOptional()
    @Min(0)
    shippingFee?: number;

    @IsNumber()
    @IsOptional()
    @Min(0)
    taxAmount?: number;

    @IsNumber()
    @IsOptional()
    @Min(0)
    totalAmount?: number;

    @IsEnum(OrderStatus)
    @IsOptional()
    status?: OrderStatus;

    @IsEnum(PaymentStatus)
    @IsOptional()
    paymentStatus?: PaymentStatus;

    @IsString()
    @IsOptional()
    adminNote?: string;
}
