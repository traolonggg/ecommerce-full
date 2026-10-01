import axiosInstance from "@/lib/api/axios";
import { defaultLocale, type Locale } from "@/i18n/config";
import type {
  ProductTranslationRow,
  SupportedLocalesResponse,
} from "@/types/api.types";

export const i18nService = {
  getSupportedLocales: async (): Promise<SupportedLocalesResponse> => {
    return axiosInstance.get("/i18n/locales");
  },

  getProductTranslationsBatch: async (
    productIds: number[],
    locale: Locale,
  ): Promise<ProductTranslationRow[]> => {
    if (locale === defaultLocale || productIds.length === 0) {
      return [];
    }
    const ids = [...new Set(productIds)].join(",");
    return axiosInstance.get("/i18n/products/translations/batch", {
      params: { ids, locale },
    });
  },
};
