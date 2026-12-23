import { IsString, MinLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Change Password DTO
 * 
 * Implements UC04.1: User changes password
 */
export class ChangePasswordDto {
    @ApiProperty({
        description: 'Current password',
        example: 'OldPassword123',
        minLength: 6,
    })
    @IsString()
    @MinLength(6, { message: 'Current password must be at least 6 characters' })
    currentPassword: string;

    @ApiProperty({
        description: 'New password (must contain letters and numbers)',
        example: 'NewSecure456',
        minLength: 6,
    })
    @IsString()
    @MinLength(6, { message: 'New password must be at least 6 characters' })
    @Matches(/^(?=.*[A-Za-z])(?=.*\d)/, {
        message: 'Password must contain both letters and numbers',
    })
    newPassword: string;

    @ApiProperty({
        description: 'Confirm new password',
        example: 'NewSecure456',
    })
    @IsString()
    confirmPassword: string;
}
