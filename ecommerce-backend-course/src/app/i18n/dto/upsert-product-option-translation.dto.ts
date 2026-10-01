import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpsertProductOptionTranslationDto {
    @ApiProperty({ example: 'Color' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    name: string;
}
