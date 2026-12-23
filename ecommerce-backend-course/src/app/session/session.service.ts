import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Session } from '../auth/entities/session.entity';
import { Repository } from 'typeorm';

@Injectable()
export class SessionService {
    constructor(
        @InjectRepository(Session)
        private readonly sessionRepository: Repository<Session>,
    ) {}

    getSession(token: string) {
        return this.sessionRepository.findOne({ where: { token } });
    }

    findAllByUserId(userId: string) {
        return this.sessionRepository.find({ where: { userId } });
    }

    deleteAllByUserId(userId: string) {
        return this.sessionRepository.delete({ userId });
    }
}
