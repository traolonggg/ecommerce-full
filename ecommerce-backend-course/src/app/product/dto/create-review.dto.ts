import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
} from 'class-validator';

export class CreateReviewDto {
    @ApiProperty({ example: 5, description: 'Điểm đánh giá từ 1 đến 5' })
    @IsInt()
    @Min(1)
    @Max(5)
    rating: number;

    @ApiPropertyOptional({ example: 'Sản phẩm rất tốt!' })
    @IsString()
    @IsOptional()
    @MaxLength(5000)
    comment?: string;

    @ApiPropertyOptional({
        example: 42,
        description: 'ID đơn hàng đã mua sản phẩm',
    })
    @IsInt()
    @IsOptional()
    orderId?: number;
}
