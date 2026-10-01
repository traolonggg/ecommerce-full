import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsBoolean,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class PayosWebhookDataDto {
    @ApiProperty()
    @IsNumber()
    orderCode: number;

    @ApiProperty()
    @IsNumber()
    amount: number;

    @ApiProperty()
    @IsString()
    description: string;

    @ApiProperty()
    @IsString()
    accountNumber: string;

    @ApiProperty()
    @IsString()
    reference: string;

    @ApiProperty()
    @IsString()
    transactionDateTime: string;

    @ApiProperty()
    @IsString()
    currency: string;

    @ApiProperty()
    @IsString()
    paymentLinkId: string;

    @ApiProperty()
    @IsString()
    code: string;

    @ApiProperty()
    @IsString()
    desc: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    counterAccountBankId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    counterAccountBankName?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    counterAccountName?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    counterAccountNumber?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    virtualAccountName?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    virtualAccountNumber?: string;
}

export class PayosWebhookDto {
    @ApiProperty()
    @IsString()
    code: string;

    @ApiProperty()
    @IsString()
    desc: string;

    @ApiProperty()
    @IsBoolean()
    success: boolean;

    @ApiProperty({ type: PayosWebhookDataDto })
    @ValidateNested()
    @Type(() => PayosWebhookDataDto)
    data: PayosWebhookDataDto;

    @ApiProperty({ description: 'Chữ ký xác thực payload' })
    @IsString()
    @IsNotEmpty()
    signature: string;
}
