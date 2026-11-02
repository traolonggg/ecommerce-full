import { IsNotEmpty, IsString, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserRoleDto {
    @ApiProperty({ example: 'admin', enum: ['admin', 'customer'] })
    @IsNotEmpty()
    @IsString()
    @IsIn(['admin', 'customer'])
    role: string;
}

