import { Injectable } from '@nestjs/common';
import { apiNotFound, apiBadRequest } from '../../shared/helpers/api-i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Category } from '../category/entities/category.entity';
import { Product } from '../product/entities/product.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { I18nResolverService } from '../i18n/i18n-resolver.service';
import type { SupportedLocale } from '../../shared/constants/i18n.constants';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class CategoryService {
    constructor(
        @InjectRepository(Category)
        private readonly categoryRepository: Repository<Category>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        private readonly i18nResolver: I18nResolverService,
        private readonly supabaseService: SupabaseService,
    ) {}

    private resolveCategoryImageUrl(category: Category): Category {
        if (category.imageUrl) {
            category.imageUrl = this.supabaseService.toPublicUrl(
                category.imageUrl,
            );
        }
        return category;
    }

    async create(dto: CreateCategoryDto) {
        const entity = this.categoryRepository.create({
            ...dto,
            imageUrl: dto.imageUrl
                ? this.supabaseService.toStoragePath(dto.imageUrl)
                : dto.imageUrl,
        });
        const saved = await this.categoryRepository.save(entity);
        return this.resolveCategoryImageUrl(saved);
    }

    async findAll(locale?: SupportedLocale) {
        const items = await this.categoryRepository.find({
            relations: { translations: { locale: true } },
            order: { id: 'DESC' },
        });
        items.forEach((item) => this.resolveCategoryImageUrl(item));
        if (!locale) return items;
        return this.i18nResolver.applyCategories(items, locale);
    }

    async findOne(id: number, locale?: SupportedLocale) {
        const entity = await this.categoryRepository.findOne({
            where: { id },
            relations: { translations: { locale: true } },
        });
        if (!entity) apiNotFound('errors.category.notFound');
        this.resolveCategoryImageUrl(entity);
        if (!locale) return entity;
        return this.i18nResolver.applyCategory(entity, locale);
    }

    async update(id: number, dto: UpdateCategoryDto) {
        const exists = await this.categoryRepository.findOne({ where: { id } });
        if (!exists) apiNotFound('errors.category.notFound');
        const payload = { ...dto };
        if (payload.imageUrl !== undefined) {
            payload.imageUrl = payload.imageUrl
                ? this.supabaseService.toStoragePath(payload.imageUrl)
                : payload.imageUrl;
        }
        await this.categoryRepository.update(id, payload);
        return this.findOne(id);
    }

    async remove(id: number) {
        const exists = await this.categoryRepository.findOne({ where: { id } });
        if (!exists) apiNotFound('errors.category.notFound');

        // UC09.1: chặn xóa danh mục còn sản phẩm đang hoạt động, yêu cầu
        // chuyển sản phẩm sang danh mục khác trước khi xóa.
        const activeProductCount = await this.productRepository.count({
            where: { categoryId: id, isActive: true, deletedAt: IsNull() },
        });
        if (activeProductCount > 0) {
            apiBadRequest('errors.category.hasActiveProducts', {
                count: activeProductCount,
            });
        }

        await this.categoryRepository.softDelete(id);
        return { success: true };
    }
}
