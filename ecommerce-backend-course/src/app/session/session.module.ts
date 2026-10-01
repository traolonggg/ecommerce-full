import { Module } from '@nestjs/common';
import { SessionService } from './session.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Session } from '../auth/entities/session.entity';

@Module({
    imports: [TypeOrmModule.forFeature([Session])],
    controllers: [],
    providers: [SessionService],
    exports: [SessionService],
})
export class SessionModule {}
