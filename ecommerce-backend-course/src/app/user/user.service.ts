import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { Repository } from 'typeorm';

@Injectable()
export class UserService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
    ) {}

    updateUser(id: string, user: UpdateUserDto) {
        return this.userRepository.update({ id }, user);
    }

    async verifyUser(email: string) {
        const user = await this.userRepository.findOne({
            where: { email: email },
        });

        return this.userRepository.update(
            {
                id: user.id,
            },
            {
                emailVerified: true,
                emailVerifiedAt: new Date(),
            },
        );
    }

    deleteUser(id: string) {
        return this.userRepository.delete(id);
    }

    getUser(id: string) {
        return this.userRepository.findOne({ where: { id } });
    }

    getAllUsers() {
        return this.userRepository.find();
    }
}
