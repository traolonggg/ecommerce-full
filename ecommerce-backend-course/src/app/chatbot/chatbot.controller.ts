import {
    Body,
    Controller,
    Get,
    HttpCode,
    HttpStatus,
    Post,
    Req,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ChatbotService } from './chatbot.service';
import { ChatMessageDto } from './dto/chat-message.dto';
import { LocaleParam } from '../../core/decorators/locale.decorator';
import type { SupportedLocale } from '../../shared/constants/i18n.constants';
import { SessionAuthService } from '../auth/session-auth.service';
import type { User } from '../user/entities/user.entity';

@ApiTags('Trợ lý AI (Chatbot)')
@Controller('chatbot')
export class ChatbotController {
    constructor(
        private readonly chatbotService: ChatbotService,
        private readonly sessionAuth: SessionAuthService,
    ) {}

    @Get('suggestions')
    @ApiOperation({
        summary: 'Lấy danh sách câu hỏi gợi ý ban đầu cho Chatbot',
        operationId: 'chatbot_suggestions',
    })
    @ApiOkResponse({
        description: 'Danh sách câu hỏi gợi ý theo ngôn ngữ hiện tại',
    })
    @HttpCode(HttpStatus.OK)
    getSuggestions(@LocaleParam() locale: SupportedLocale) {
        return this.chatbotService.getStarterSuggestions(locale);
    }

    @Post('message')
    @ApiOperation({
        summary: 'Gửi câu hỏi tới Trợ lý AI tư vấn mua sắm',
        operationId: 'chatbot_send_message',
    })
    @ApiOkResponse({
        description:
            'Phản hồi của Chatbot kèm danh sách sản phẩm, mã giảm giá hoặc đơn hàng liên quan',
    })
    @HttpCode(HttpStatus.OK)
    async sendMessage(
        @Body() dto: ChatMessageDto,
        @LocaleParam() locale: SupportedLocale,
        @Req() req: any,
    ) {
        let user: User | null = null;
        try {
            user = await this.sessionAuth.resolveAuthenticatedUser(
                req.headers,
            );
        } catch {
            user = null;
        }

        return this.chatbotService.handleMessage(dto, locale, user);
    }
}

