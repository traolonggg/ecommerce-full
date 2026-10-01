import { Injectable } from '@nestjs/common';
import { apiNotFound } from '../../shared/helpers/api-i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from '../account/entities/account.entity';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';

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
}
