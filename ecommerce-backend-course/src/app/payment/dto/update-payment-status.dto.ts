import { IsOptional, IsString } from 'class-validator';

export class UpdatePaymentStatusDto {
    @IsString()
    @IsOptional()
    transactionId?: string;

    @IsString()
    @IsOptional()
    gatewayResponse?: string;

    @IsString()
    @IsOptional()
    note?: string;
}
