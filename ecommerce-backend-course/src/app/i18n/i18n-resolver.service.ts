import { Injectable } from '@nestjs/common';
import {
    DEFAULT_LOCALE,
    type SupportedLocale,
} from '../../shared/constants/i18n.constants';
import { Category } from '../category/entities/category.entity';
import { Product } from '../product/entities/product.entity';
import { ProductOption } from '../product/entities/product-option.entity';
import { ProductOptionValue } from '../product/entities/product-option-value.entity';
import { ProductAttribute } from '../product/entities/product-attribute.entity';
import { CategoryTranslation } from '../category/entities/category-translation.entity';
import { ProductTranslation } from '../product/entities/product-translation.entity';
import { ProductOptionTranslation } from '../product/entities/product-option-translation.entity';
import { ProductOptionValueTranslation } from '../product/entities/product-option-value-translation.entity';
import { ProductAttributeTranslation } from '../product/entities/product-attribute-translation.entity';

@Injectable()
export class I18nResolverService {
    applyCategory(category: Category, locale: SupportedLocale): Category {
        if (locale === DEFAULT_LOCALE) return category;
        const t = this.pickCategoryTranslation(category.translations, locale);
        if (!t) return category;
        return {
            ...category,
            name: t.name,
            description: t.description ?? category.description,
            locale,
        } as Category & { locale: SupportedLocale };
    }

    applyCategories(
        categories: Category[],
        locale: SupportedLocale,
    ): Category[] {
        return categories.map((c) => this.applyCategory(c, locale));
    }

    applyProduct(product: Product, locale: SupportedLocale): Product {
        if (locale === DEFAULT_LOCALE) return product;
        const t = this.pickProductTranslation(product.translations, locale);
        const next: Product = { ...product };
        if (t) {
            next.name = t.name;
            next.shortDescription =
                t.shortDescription ?? product.shortDescription;
            next.description = t.description ?? product.description;
        }
        if (product.options?.length) {
            next.options = product.options.map((o) =>
                this.applyProductOption(o, locale),
            );
        }
        if (product.attributes?.length) {
            next.attributes = product.attributes.map((a) =>
                this.applyProductAttribute(a, locale),
            );
        }
        return Object.assign(next, { locale }) as Product & {
            locale: SupportedLocale;
        };
    }

    applyProductOption(
        option: ProductOption,
        locale: SupportedLocale,
    ): ProductOption {
        if (locale === DEFAULT_LOCALE) return option;
        const t = this.pickOptionTranslation(option.translations, locale);
        const next: ProductOption = {
            ...option,
            name: t?.name ?? option.name,
        };
        if (option.values?.length) {
            next.values = option.values.map((v) =>
                this.applyProductOptionValue(v, locale),
            );
        }
        return next;
    }

    applyProductOptionValue(
        value: ProductOptionValue,
        locale: SupportedLocale,
    ): ProductOptionValue {
        if (locale === DEFAULT_LOCALE) return value;
        const t = this.pickOptionValueTranslation(value.translations, locale);
        if (!t) return value;
        return { ...value, label: t.label };
    }

    applyProductAttribute(
        attr: ProductAttribute,
        locale: SupportedLocale,
    ): ProductAttribute {
        if (locale === DEFAULT_LOCALE) return attr;
        const t = this.pickAttributeTranslation(attr.translations, locale);
        if (!t) return attr;
        return {
            ...attr,
            key: t.key,
            value: t.value,
            group: t.group ?? attr.group,
        };
    }

    private translationCode(row: {
        locale?: { code?: string };
    }): string | undefined {
        return row.locale?.code;
    }

    private pickCategoryTranslation(
        translations: CategoryTranslation[] | undefined,
        locale: SupportedLocale,
    ): CategoryTranslation | undefined {
        return translations?.find(
            (row) => this.translationCode(row) === locale,
        );
    }

    private pickProductTranslation(
        translations: ProductTranslation[] | undefined,
        locale: SupportedLocale,
    ): ProductTranslation | undefined {
        return translations?.find(
            (row) => this.translationCode(row) === locale,
        );
    }

    private pickOptionTranslation(
        translations: ProductOptionTranslation[] | undefined,
        locale: SupportedLocale,
    ): ProductOptionTranslation | undefined {
        return translations?.find(
            (row) => this.translationCode(row) === locale,
        );
    }

    private pickOptionValueTranslation(
        translations: ProductOptionValueTranslation[] | undefined,
        locale: SupportedLocale,
    ): ProductOptionValueTranslation | undefined {
        return translations?.find(
            (row) => this.translationCode(row) === locale,
        );
    }

    private pickAttributeTranslation(
        translations: ProductAttributeTranslation[] | undefined,
        locale: SupportedLocale,
    ): ProductAttributeTranslation | undefined {
        return translations?.find(
            (row) => this.translationCode(row) === locale,
        );
    }
}
