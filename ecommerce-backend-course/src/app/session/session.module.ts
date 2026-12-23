import { Module } from '@nestjs/common';
import { SessionService } from './session.service';
import { TokenBlacklistService } from './token-blacklist.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Session } from '../auth/entities/session.entity';

@Module({
    imports: [TypeOrmModule.forFeature([Session])],
    controllers: [],
    providers: [SessionService, TokenBlacklistService],
    exports: [SessionService, TokenBlacklistService],
})
export class SessionModule {}
