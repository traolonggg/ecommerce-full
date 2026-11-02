import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class QueryReviewDto {
    @ApiPropertyOptional({ example: 1, description: 'Số trang (bắt đầu từ 1)' })
    @IsInt()
    @Min(1)
    @IsOptional()
    @Type(() => Number)
    page?: number = 1;

    @ApiPropertyOptional({ example: 10, description: 'Số review mỗi trang' })
    @IsInt()
    @Min(1)
    @Max(50)
    @IsOptional()
    @Type(() => Number)
    limit?: number = 10;

    @ApiPropertyOptional({
        example: 5,
        description: 'Lọc theo số sao (1–5)',
    })
    @IsInt()
    @Min(1)
    @Max(5)
    @IsOptional()
    @Type(() => Number)
    rating?: number;
}
