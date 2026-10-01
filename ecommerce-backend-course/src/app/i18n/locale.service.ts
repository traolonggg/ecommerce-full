import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
    OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Locale } from '../product/entities/locale.entity';
import { DEFAULT_LOCALE } from 'src/shared/constants/i18n.constants';
import { setSupportedLocaleCodes } from 'src/shared/utils/locale.util';
import { apiBadRequest } from 'src/shared/helpers/api-i18n';
import { DataSource, Repository } from 'typeorm';
import { CreateLocaleDto } from './dto/create-locale.dto';
import { UpdateLocaleDto } from './dto/update-locale.dto';

const SEED_LOCALES: Array<{
    code: string;
    name: string;
    nativeName: string;
    isDefault: boolean;
    displayOrder: number;
}> = [
    {
        code: 'vi',
        name: 'Vietnamese',
        nativeName: 'Tiếng Việt',
        isDefault: true,
        displayOrder: 0,
    },
    {
        code: 'en',
        name: 'English',
        nativeName: 'English',
        isDefault: false,
        displayOrder: 1,
    },
    {
        code: 'ja',
        name: 'Japanese',
        nativeName: '日本語',
        isDefault: false,
        displayOrder: 2,
    },
    {
        code: 'ko',
        name: 'Korean',
        nativeName: '한국어',
        isDefault: false,
        displayOrder: 3,
    },
];

@Injectable()
export class LocaleService implements OnModuleInit {
    private byCode = new Map<string, Locale>();
    private byId = new Map<number, Locale>();
    private defaultLocale: Locale | null = null;

    constructor(
        @InjectRepository(Locale)
        private readonly localeRepo: Repository<Locale>,
        private readonly dataSource: DataSource,
    ) {}

    async onModuleInit(): Promise<void> {
        await this.ensureSeeded();
        await this.reload();
    }

    async reload(): Promise<void> {
        const rows = await this.localeRepo.find({
            where: { isActive: true },
            order: { displayOrder: 'ASC', id: 'ASC' },
        });
        this.byCode.clear();
        this.byId.clear();
        this.defaultLocale = null;
        for (const row of rows) {
            this.byCode.set(row.code, row);
            this.byId.set(row.id, row);
            if (row.isDefault) this.defaultLocale = row;
        }
        if (!this.defaultLocale) {
            this.defaultLocale =
                this.byCode.get(DEFAULT_LOCALE) ?? rows[0] ?? null;
        }
        setSupportedLocaleCodes(rows.map((r) => r.code));
    }

    getDefaultLocale(): Locale {
        if (!this.defaultLocale) {
            apiBadRequest('errors.common.noDefaultLocale');
        }
        return this.defaultLocale;
    }

    getDefaultLocaleCode(): string {
        return this.getDefaultLocale().code;
    }

    listActive(): Locale[] {
        return [...this.byCode.values()];
    }

    listForApi() {
        return {
            defaultLocale: this.getDefaultLocaleCode(),
            locales: this.listActive().map((l) => ({
                id: l.id,
                code: l.code,
                name: l.name,
                nativeName: l.nativeName,
                isDefault: l.isDefault,
                displayOrder: l.displayOrder,
            })),
        };
    }

    /** Locale dùng cho query/header (vi, en, …) */
    resolveByCode(code: string): Locale {
        const normalized = code.trim().toLowerCase().split('-')[0];
        const row = this.byCode.get(normalized);
        if (!row) {
            apiBadRequest('errors.common.invalidLocale', {
                locales: [...this.byCode.keys()].join(', '),
            });
        }
        return row;
    }

    /** Locale được phép lưu trong bảng *_translations */
    resolveTranslatableByCode(code: string): Locale {
        const row = this.resolveByCode(code);
        if (row.isDefault) {
            apiBadRequest('errors.common.defaultLocaleNoTranslation', {
                locale: row.code,
            });
        }
        return row;
    }

    getCodeById(localeId: number): string {
        return this.byId.get(localeId)?.code ?? '';
    }

    getTranslationLocales(): Locale[] {
        return this.listActive().filter((l) => !l.isDefault);
    }

    async createLocale(dto: CreateLocaleDto): Promise<Locale> {
        const code = dto.code.trim().toLowerCase();
        const existing = await this.localeRepo.findOne({ where: { code } });
        if (existing) {
            throw new ConflictException(`Locale code "${code}" already exists`);
        }

        if (dto.isDefault) {
            await this.localeRepo.update(
                { isDefault: true },
                { isDefault: false },
            );
        }

        const created = await this.localeRepo.save(
            this.localeRepo.create({
                code,
                name: dto.name.trim(),
                nativeName: dto.nativeName?.trim() || null,
                isDefault: dto.isDefault ?? false,
                isActive: dto.isActive ?? true,
                displayOrder: dto.displayOrder ?? 0,
            }),
        );

        await this.reload();
        await this.bumpProductsForElkReindex();
        return created;
    }

    async updateLocale(id: number, dto: UpdateLocaleDto): Promise<Locale> {
        const current = await this.localeRepo.findOne({ where: { id } });
        if (!current) {
            throw new NotFoundException(`Locale #${id} not found`);
        }

        let nextCode = current.code;
        if (dto.code !== undefined) {
            nextCode = dto.code.trim().toLowerCase();
            const dup = await this.localeRepo.findOne({
                where: { code: nextCode },
            });
            if (dup && dup.id !== id) {
                throw new ConflictException(
                    `Locale code "${nextCode}" already exists`,
                );
            }
        }

        if (dto.isDefault === true) {
            await this.localeRepo.update(
                { isDefault: true },
                { isDefault: false },
            );
        }

        const payload: Partial<Locale> = {
            code: nextCode,
            name: dto.name !== undefined ? dto.name.trim() : current.name,
            nativeName:
                dto.nativeName !== undefined
                    ? dto.nativeName.trim() || null
                    : current.nativeName,
            isDefault: dto.isDefault ?? current.isDefault,
            isActive: dto.isActive ?? current.isActive,
            displayOrder: dto.displayOrder ?? current.displayOrder,
        };

        if (current.isDefault && dto.isDefault === false) {
            throw new BadRequestException(
                'Default locale cannot be set to non-default.',
            );
        }

        await this.localeRepo.update(id, payload);
        await this.reload();
        await this.bumpProductsForElkReindex();

        const updated = await this.localeRepo.findOne({ where: { id } });
        if (!updated) {
            throw new NotFoundException(`Locale #${id} not found`);
        }
        return updated;
    }

    async removeLocale(id: number): Promise<{ success: true }> {
        const current = await this.localeRepo.findOne({ where: { id } });
        if (!current) {
            throw new NotFoundException(`Locale #${id} not found`);
        }
        if (current.isDefault) {
            throw new BadRequestException('Default locale cannot be deleted.');
        }

        await this.localeRepo.remove(current);
        await this.reload();
        await this.bumpProductsForElkReindex();
        return { success: true };
    }

    private async ensureSeeded(): Promise<void> {
        const count = await this.localeRepo.count();
        if (count > 0) return;
        await this.localeRepo.save(
            SEED_LOCALES.map((s) => this.localeRepo.create(s)),
        );
    }

    /**
     * Logstash JDBC chỉ sync khi updated_at tăng.
     * Locale CRUD không đụng trực tiếp product/category timestamps, nên cần bump
     * để ELK re-index và phản ánh code locale mới ngay.
     */
    private async bumpProductsForElkReindex(): Promise<void> {
        await this.dataSource.query(`
            UPDATE products
            SET updated_at = NOW()
            WHERE deleted_at IS NULL
        `);
    }
}
