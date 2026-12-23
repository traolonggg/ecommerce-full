import { Injectable } from '@nestjs/common';
import { apiNotFound, apiBadRequest } from '../../shared/helpers/api-i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from '../account/entities/account.entity';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import {
    hashPassword,
    verifyPassword,
} from '../../shared/utils/password-hash.util';

@Injectable()
export class AccountService {
    constructor(
        @InjectRepository(Account)
        private readonly accountRepository: Repository<Account>,
    ) {}

    async create(dto: CreateAccountDto) {
        const entity = this.accountRepository.create(dto);
        return await this.accountRepository.save(entity);
    }

    async findAll() {
        return await this.accountRepository.find({
            order: { createdAt: 'DESC' },
            relations: ['user'],
        });
    }

    async findPage(pageNumber: number, pageSize: number) {
        const take = Math.max(1, Math.min(pageSize, 100));
        const page = Math.max(1, pageNumber);
        const skip = (page - 1) * take;

        const [items, totalItems] = await this.accountRepository.findAndCount({
            order: { createdAt: 'DESC' },
            relations: ['user'],
            skip,
            take,
        });

        return {
            items,
            page,
            pageSize: take,
            totalItems,
        };
    }

    async findOne(id: string) {
        const entity = await this.accountRepository.findOne({
            where: { id },
            relations: ['user'],
        });
        if (!entity) apiNotFound('errors.account.notFound');
        return entity;
    }

    async update(id: string, dto: UpdateAccountDto) {
        const exists = await this.accountRepository.findOne({ where: { id } });
        if (!exists) apiNotFound('errors.account.notFound');
        await this.accountRepository.update(id, dto);
        return this.findOne(id);
    }

    async remove(id: string) {
        const exists = await this.accountRepository.findOne({ where: { id } });
        if (!exists) apiNotFound('errors.account.notFound');
        await this.accountRepository.delete(id);
        return { success: true };
    }

    /**
     * Change user password
     * 
     * Implements UC04.1: User changes password
     * 
     * @param userId User ID (from Account.userId field)
     * @param dto Change password DTO
     * @returns Success message
     * @throws apiBadRequest if validation fails
     */
    async changePassword(userId: string, dto: ChangePasswordDto) {
        // Validate passwords match
        if (dto.newPassword !== dto.confirmPassword) {
            apiBadRequest('errors.account.passwordChangeFailed');
        }

        // Validate new password is different from current
        if (dto.currentPassword === dto.newPassword) {
            apiBadRequest('errors.account.passwordChangeFailed');
        }

        // Find account with password (credential provider)
        const account = await this.accountRepository.findOne({
            where: {
                userId,
                providerId: 'credential', // Assuming credential-based auth
            },
        });

        if (!account || !account.password) {
            apiBadRequest('errors.account.notFound');
        }

        // Verify current password (scrypt, same algorithm Better Auth uses)
        const isValidPassword = await verifyPassword(
            dto.currentPassword,
            account.password,
        );
        if (!isValidPassword) {
            apiBadRequest('errors.account.currentPasswordIncorrect');
        }

        // Hash new password with the same scrypt format Better Auth expects,
        // so the account can still log in via the frontend afterwards
        const hashedPassword = await hashPassword(dto.newPassword);
        await this.accountRepository.update(account.id, {
            password: hashedPassword,
        });

        return {
            success: true,
            message: 'Password changed successfully',
        };
    }
}
