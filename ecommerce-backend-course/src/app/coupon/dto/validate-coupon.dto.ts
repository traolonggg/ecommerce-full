import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class ValidateCouponDto {
    @ApiProperty({ example: 'SALE10' })
    @IsString()
    code: string;

    @ApiPropertyOptional({
        example: 500000,
        description: 'Tổng tiền hàng để tính preview (tùy chọn)',
    })
    @IsNumber()
    @IsOptional()
    @Min(0)
    subtotal?: number;
}
