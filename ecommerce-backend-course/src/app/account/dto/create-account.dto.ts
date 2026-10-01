import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsDateString } from 'class-validator';

export class CreateAccountDto {
    @ApiProperty()
    @IsString()
    id: string;

    @ApiProperty()
    @IsString()
    accountId: string;

    @ApiProperty()
    @IsString()
    providerId: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    userId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    accessToken?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    refreshToken?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    idToken?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDateString()
    accessTokenExpiresAt?: Date;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDateString()
    refreshTokenExpiresAt?: Date;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    scope?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    password?: string;
}
