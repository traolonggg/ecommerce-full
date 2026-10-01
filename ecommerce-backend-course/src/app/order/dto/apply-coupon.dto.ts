import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class ApplyCouponDto {
    @ApiProperty({ example: 'SALE10', description: 'Mã coupon' })
    @IsString()
    @MinLength(2)
    code: string;
}
