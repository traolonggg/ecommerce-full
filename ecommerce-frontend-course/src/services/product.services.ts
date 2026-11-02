import axiosInstance from '@/lib/api/axios';
import { mapApiResponseToProductDetail } from '@/lib/product/map-product-detail';
import { getClientLocale } from '@/lib/locale/locale';
import type { Locale } from '@/i18n/config';
import type {
  ProductSearchQuery,
  ProductResponse,
  ProductDetail,
  Category,
} from '@/types/api.types';

export const productService = {
  getCategories: async (locale?: Locale): Promise<Category[]> => {
    const loc = locale ?? getClientLocale();
    return axiosInstance.get('/category', {
      params: { locale: loc },
    });
  },

  searchProducts: async (
    query: ProductSearchQuery,
    locale?: Locale,
  ): Promise<ProductResponse> => {
    const loc = locale ?? getClientLocale();
    const params: Record<string, string | number | boolean> = {
      page: query.page || 1,
      limit: query.limit || 16,
      locale: loc,
    };

    if (query.query) params.query = query.query;
    if (query.sortBy) params.sortBy = query.sortBy;
    if (query.categoryId) params.categoryId = query.categoryId;
    if (query.minPrice) params.minPrice = query.minPrice;
    if (query.maxPrice) params.maxPrice = query.maxPrice;
    if (query.isActive !== undefined) params.isActive = query.isActive;

    const result: ProductResponse = await axiosInstance.get(
      '/elk-product/search',
      { params },
    );

    return result;
  },

  getProductById: async (id: number, locale?: Locale): Promise<ProductDetail> => {
    const loc = locale ?? getClientLocale();
    const response: unknown = await axiosInstance.get(`/product/${id}`, {
      params: { locale: loc },
    });
    return mapApiResponseToProductDetail(response);
  },

  createProduct: async (data: any): Promise<ProductDetail> => {
    return axiosInstance.post('/product', data);
  },

  updateProduct: async (id: number, data: any): Promise<ProductDetail> => {
    return axiosInstance.put(`/product/${id}`, data);
  },

  deleteProduct: async (id: number): Promise<{ success: boolean }> => {
    return axiosInstance.delete(`/product/${id}`);
  },

  createCategory: async (data: any): Promise<Category> => {
    return axiosInstance.post('/category', data);
  },

  updateCategory: async (id: number, data: any): Promise<Category> => {
    return axiosInstance.put(`/category/${id}`, data);
  },

  deleteCategory: async (id: number): Promise<{ success: boolean }> => {
    return axiosInstance.delete(`/category/${id}`);
  },
};
