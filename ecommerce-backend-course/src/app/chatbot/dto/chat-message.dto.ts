import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    IsArray,
    IsIn,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
    ValidateNested,
    ArrayMaxSize,
} from 'class-validator';

export class ChatHistoryItemDto {
    @ApiProperty({ enum: ['user', 'assistant'] })
    @IsIn(['user', 'assistant'])
    role: 'user' | 'assistant';

    @ApiProperty({ maxLength: 1000 })
    @IsString()
    @IsNotEmpty()
    @MaxLength(1000)
    content: string;
}

export class ChatMessageDto {
    @ApiProperty({
        description: 'Nội dung câu hỏi của người dùng',
        example: 'Tìm giúp tôi laptop dưới 30 triệu',
    })
    @IsString()
    @IsNotEmpty()
    @MaxLength(1000)
    message: string;

    @ApiPropertyOptional({
        description: 'Lịch sử hội thoại gần nhất (tối đa 10 tin nhắn)',
        type: [ChatHistoryItemDto],
    })
    @IsOptional()
    @IsArray()
    @ArrayMaxSize(10)
    @ValidateNested({ each: true })
    @Type(() => ChatHistoryItemDto)
    history?: ChatHistoryItemDto[];
}

