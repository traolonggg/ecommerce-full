import { cacheLife, cacheTag } from "next/cache";
import { productServerService } from "@/services/product-server.services";
import type { Locale } from "@/i18n/config";
import type { Category } from "@/types/api.types";

export async function getCategoriesCached(
  locale: Locale,
): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  cacheTag(`categories-${locale}`);

  try {
    return await productServerService.getCategories(locale, { skipAuth: true });
  } catch {
    return [];
  }
}
