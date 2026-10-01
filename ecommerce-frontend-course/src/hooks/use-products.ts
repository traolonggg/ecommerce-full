import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { productService } from '@/services/product.services';
import type { ProductDetail, ProductResponse, ProductSearchQuery } from '@/types/api.types';
import type { Locale } from '@/i18n/config';

function catalogInfiniteQueryKey(query: ProductSearchQuery, locale: Locale) {
  return {
    locale,
    query: query.query,
    categoryId: query.categoryId,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    sortBy: query.sortBy ?? 'relevance',
    limit: query.limit ?? 16,
  };
}

export const useInfiniteProducts = (
  query: ProductSearchQuery,
  options?: { initialPage?: ProductResponse; enabled?: boolean },
) => {
  const locale = useLocale() as Locale;
  const base: ProductSearchQuery = {
    ...query,
    page: 1,
    limit: query.limit ?? 16,
  };

  return useInfiniteQuery({
    enabled: options?.enabled !== false,
    queryKey: ['products', 'infinite', catalogInfiniteQueryKey(base, locale)],
    queryFn: ({ pageParam = 1 }) =>
      productService.searchProducts(
        {
          ...base,
          page: pageParam as number,
          limit: 16,
        },
        locale,
      ),
    getNextPageParam: (lastPage) => {
      const currentPage = lastPage.page;
      const totalPages = Math.ceil(lastPage.total / (lastPage.limit || 16));
      if (currentPage < totalPages) {
        return currentPage + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
    staleTime: options?.initialPage ? Infinity : 60 * 1000,
    initialData: options?.initialPage
      ? { pages: [options.initialPage], pageParams: [1] }
      : undefined,
  });
};

export const useProduct = (id: number) => {
  const locale = useLocale() as Locale;

  return useQuery<ProductDetail>({
    queryKey: ['product', id, locale],
    queryFn: () => productService.getProductById(id, locale),
    enabled: !!id,
    staleTime: Infinity,
  });
};
