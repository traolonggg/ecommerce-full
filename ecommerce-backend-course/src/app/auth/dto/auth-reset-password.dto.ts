import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class AuthResetPasswordDto {
    @ApiProperty({ description: 'Token từ email đặt lại mật khẩu' })
    @IsString()
    token: string;

    @ApiProperty({ example: 'MatKhauMoiDu18KyTu', minLength: 8 })
    @IsString()
    @MinLength(8)
    newPassword: string;
}
