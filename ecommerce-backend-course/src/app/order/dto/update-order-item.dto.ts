import { IsNumber, Min, IsOptional } from 'class-validator';

export class UpdateOrderItemDto {
    @IsNumber()
    @Min(1)
    @IsOptional()
    quantity?: number;
}
