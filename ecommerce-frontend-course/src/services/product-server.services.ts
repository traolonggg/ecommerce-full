import { mapApiResponseToProductDetail } from '@/lib/product/map-product-detail';
import { serverApiGet } from '@/lib/api/server-api';
import { getServerLocale } from '@/lib/locale/server-locale';
import type { Locale } from '@/i18n/config';
import type {
  ProductSearchQuery,
  ProductResponse,
  ProductDetail,
  ProductPricing,
  Category,
} from '@/types/api.types';

export const productServerService = {
  getCategories: async (locale?: Locale, opts?: { skipAuth?: boolean }): Promise<Category[]> => {
    const loc = locale ?? (await getServerLocale());
    return serverApiGet<Category[]>('/category', { locale: loc, skipAuth: opts?.skipAuth });
  },

  searchProducts: async (
    query: ProductSearchQuery,
    locale?: Locale,
  ): Promise<ProductResponse> => {
    const loc = locale ?? (await getServerLocale());
    const params: Record<string, string | number | boolean> = {
      page: query.page || 1,
      limit: query.limit || 16,
    };

    if (query.query) params.query = query.query;
    if (query.sortBy) params.sortBy = query.sortBy;
    if (query.categoryId) params.categoryId = query.categoryId;
    if (query.minPrice) params.minPrice = query.minPrice;
    if (query.maxPrice) params.maxPrice = query.maxPrice;
    if (query.isActive !== undefined) params.isActive = query.isActive;

    const result = await serverApiGet<ProductResponse>('/elk-product/search', {
      locale: loc,
      params,
    });

    return result;
  },

  getProductById: async (
    id: number,
    locale?: Locale,
    opts?: { skipAuth?: boolean },
  ): Promise<ProductDetail> => {
    const loc = locale ?? (await getServerLocale());
    const response = await serverApiGet<unknown>(`/product/${id}`, {
      locale: loc,
      skipAuth: opts?.skipAuth,
    });
    return mapApiResponseToProductDetail(response);
  },

  getProductPricing: async (
    id: number,
    locale?: Locale,
  ): Promise<ProductPricing> => {
    const loc = locale ?? (await getServerLocale());
    return serverApiGet<ProductPricing>(`/product/${id}/pricing`, {
      locale: loc,
    });
  },
};
