import { ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsInt,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
} from 'class-validator';

export class UpdateReviewDto {
    @ApiPropertyOptional({ example: 4, description: 'Điểm đánh giá từ 1 đến 5' })
    @IsInt()
    @Min(1)
    @Max(5)
    @IsOptional()
    rating?: number;

    @ApiPropertyOptional({ example: 'Đã cập nhật đánh giá' })
    @IsString()
    @IsOptional()
    @MaxLength(5000)
    comment?: string;
}
