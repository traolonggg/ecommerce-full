import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateAddressDto {
    @ApiProperty({ example: 'Nguyễn Văn A' })
    @IsString()
    @MaxLength(255)
    fullName: string;

    @ApiProperty({ example: '0901234567' })
    @IsString()
    @MaxLength(32)
    phone: string;

    @ApiProperty({ example: '123 Đường ABC' })
    @IsString()
    @MaxLength(500)
    addressLine1: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @MaxLength(500)
    addressLine2?: string;

    @ApiProperty({ example: 'TP.HCM' })
    @IsString()
    @MaxLength(100)
    city: string;

    @ApiProperty({ example: 'Quận 1' })
    @IsString()
    @MaxLength(100)
    district: string;

    @ApiProperty({ example: 'Phường Bến Nghé' })
    @IsString()
    @MaxLength(100)
    ward: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @MaxLength(20)
    postalCode?: string;

    @ApiPropertyOptional({ default: false })
    @IsOptional()
    @IsBoolean()
    isDefault?: boolean;
}
