import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { Repository, Like } from 'typeorm';
import { UserRole } from '../../shared/types/enums';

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

        if (!user) {
            throw new NotFoundException('User not found');
        }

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

    async getUsersPaginated(query: QueryUserDto) {
        const page = Math.max(1, Number(query.page || 1));
        const limit = Math.max(1, Math.min(Number(query.limit || 10), 100));
        const skip = (page - 1) * limit;

        const qb = this.userRepository.createQueryBuilder('user');

        if (query.search) {
            qb.where('user.name ILIKE :search OR user.email ILIKE :search', {
                search: `%${query.search}%`,
            });
        }

        if (query.role) {
            qb.andWhere('user.role = :role', { role: query.role });
        }

        qb.orderBy('user.createdAt', 'DESC').skip(skip).take(limit);

        const [items, totalItems] = await qb.getManyAndCount();

        return {
            items,
            page,
            pageSize: limit,
            totalItems,
            totalPages: Math.ceil(totalItems / limit),
        };
    }

    async updateUserRole(id: string, role: string) {
        const user = await this.getUser(id);
        if (!user) {
            throw new NotFoundException('User not found');
        }
        await this.userRepository.update({ id }, { role: role as UserRole });
        return this.getUser(id);
    }
}
