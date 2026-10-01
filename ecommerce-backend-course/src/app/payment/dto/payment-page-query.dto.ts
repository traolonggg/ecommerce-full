import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { LocaleQueryDto } from '../../../shared/dto/locale-query.dto';

const toNumber = ({ value }: { value: any }) => {
    const num = Number(value);
    return Number.isNaN(num) ? undefined : num;
};

export class PaymentPageQueryDto extends LocaleQueryDto {
    @IsOptional()
    @Transform(toNumber)
    @IsNumber()
    @Min(1)
    @Max(200)
    pageNumber?: number = 1;

    @IsOptional()
    @Transform(toNumber)
    @IsNumber()
    @Min(1)
    @Max(200)
    pageSize?: number = 10;

    // Lọc theo order_id (FK)
    @IsOptional()
    @Transform(toNumber)
    @IsNumber()
    orderId?: number;

    // Lọc theo status
    @IsOptional()
    @IsString()
    status?: string;

    // Chỉ dùng khi role ADMIN muốn xem payment của user khác
    @IsOptional()
    @IsString()
    userId?: string;
}
